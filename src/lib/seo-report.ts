import Anthropic from '@anthropic-ai/sdk';
import { kv, pairs } from './kv';
import { send } from './telegram';
import { siteSnapshot, type SiteSnapshot } from './search-console';

/*
 * Еженедельный SEO-отчёт владельцу в Telegram (по понедельникам, крон в edge-worker.js → /api/seo).
 * 1. Берём данные Search Console обоих сайтов (src/lib/search-console.ts).
 * 2. Claude разбирает их, ищет в интернете 2–3 места, где о сайтах можно рассказать, и пишет отчёт.
 * 3. Бот присылает отчёт в чат владельца: аккаунт из ADMIN_EMAILS, привязавший Telegram на сайте
 *    (или чат из SEO_TG_CHAT, если задан).
 * Ключ Claude — ANTHROPIC_API_KEY на Cloud Run. Сам агент ничего не публикует и не рассылает:
 * ссылки, которые расставляет робот, Google считает спамом.
 *
 * Redis: seo:last — прошлый отчёт (чтобы следить за советами и не повторяться),
 *        seo:sent:<день> — отчёт за этот день уже отправлен.
 */

export const SITES = ['sc-domain:themoviemood.com', 'sc-domain:thepremiero.com'];
const MODEL = 'claude-opus-5-5';

const ABOUT = `
Владелец — один человек, не программист. Он сам публикует посты и отправляет письма; код и выкладку делает Claude в отдельных сессиях с его одобрения. Отвечай по-русски, просто, без жаргона.

themoviemood.com (MovieMood): подбор фильмов и сериалов по настроению, страницы фильмов, «похожие фильмы», подборки к праздникам. 6 языков (en, uk, ru, es, de, fr, по URL /es/…). Данные TMDB. В конце октября 2026 сайт переезжал (Vercel → Cloudflare Workers), Google видел ошибки и в ноябре выкинул из индекса около 28 тыс. страниц («Crawled - currently not indexed» по всему сайту). 11.11.2026: слабые страницы фильмов и все страницы людей закрыты noindex и убраны из карты сайта, на страницах фильмов появились блоки «Подходит под настроение», «Если понравилось», «Фильмы серии». Ждём, вернётся ли доверие Google.

thepremiero.com (Premiero): календарь премьер фильмов, сериалов и игр по странам (без России), напоминания в Telegram-боте @premiero_release_bot и на почту, вход через Google, «Мой список». Языки: en, uk, es, de, fr и др. Домен с 22.10.2026. Растёт: в начале ноября 30–60 кликов в день.

Реклама и партнёрские ссылки пока выключены: нужна лицензия TMDB ($150/мес) и трафик от ~100 тыс. просмотров в месяц. Цель — вырастить трафик.`;

const RULES = `
Правила:
- Никакого ссылочного спама: не советуй покупать ссылки, обмен ссылками, каталоги-помойки, комментарии и посты ради ссылки, массовые письма. Только места, где сайт полезен людям, и владелец пишет туда сам, от своего имени, по правилам площадки.
- Места для рассказа о сайтах ищи веб-поиском и давай только реально существующие, с адресом. Проверь, что там разрешено рассказывать о своих проектах (правила сабреддита и т. п.). Не повторяй места из прошлого отчёта, если владелец не ответил, что не успел.
- Советы по сайту — конкретные: какая страница или запрос, что именно поменять (заголовок, описание, текст, ссылки), и почему по цифрам. Не больше 5. Если в прошлом отчёте был совет — посмотри по цифрам, помог ли он.
- Не выдумывай цифры: бери только из данных ниже. Свежие дни в Search Console неполные, это уже учтено (неделя кончается 3 дня назад).
- Пиши обычным текстом без Markdown и HTML (это сообщение Telegram): без звёздочек, решёток, таблиц. Списки — строками с «— » или цифрами. Ссылки — просто адресом.
- Длина отчёта — до 3500 знаков.

Структура:
1. Главное за неделю — по каждому сайту 2–3 строки: клики и показы против прошлой недели, что заметно изменилось и почему (по данным).
2. Что поправить на сайтах — 3–5 пунктов.
3. Где рассказать о сайтах — 2–3 места: адрес, почему подходит, правило площадки и короткий готовый текст поста или письма (на языке площадки).
4. Что проверить в следующий раз — 1–2 строки.

Сначала, если нужно, сделай поиск, а сам отчёт целиком выведи между <report> и </report>.`;

const anthropic = () => new Anthropic();
export const hasClaude = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Попросить Claude написать отчёт. Возвращает текст отчёта. */
async function writeReport(snapshots: SiteSnapshot[], previous: string | null, today: string) {
  const client = anthropic();
  const messages: Anthropic.Beta.BetaMessageParam[] = [{
    role: 'user',
    content: `Сегодня ${today}. Напиши еженедельный SEO-отчёт.

${previous ? `Прошлый отчёт (для сравнения и чтобы не повторяться):\n<previous>\n${previous}\n</previous>` : 'Это первый отчёт, прошлого нет.'}

Данные Search Console (JSON):
<data>
${JSON.stringify(snapshots)}
</data>`,
  }];

  // Веб-поиск работает на стороне Anthropic; длинный поиск может прерваться паузой (pause_turn) —
  // тогда отправляем разговор как есть, и модель продолжает. Не больше 4 продолжений.
  for (let round = 0; round < 5; round++) {
    const response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      // запасная модель, если основная откажется отвечать (бывает на ложных срабатываниях защиты)
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'high' },
      system: `Ты — SEO-помощник двух сайтов о кино. Раз в неделю ты разбираешь данные Google Search Console и пишешь владельцу короткий отчёт.\n${ABOUT}\n${RULES}`,
      tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 5 }],
      messages,
    });
    if (response.stop_reason === 'pause_turn') {
      messages.push({ role: 'assistant', content: response.content });
      continue;
    }
    if (response.stop_reason === 'refusal') throw new Error('Claude отказался писать отчёт');
    const text = response.content.flatMap(b => (b.type === 'text' ? [b.text] : [])).join('');
    const m = /<report>([\s\S]*?)(?:<\/report>|$)/.exec(text);
    return (m ? m[1] : text).trim();
  }
  throw new Error('Claude не закончил отчёт за 5 шагов');
}

/** Чат владельца: SEO_TG_CHAT или Telegram, привязанный к аккаунту из ADMIN_EMAILS. */
export async function ownerChat(): Promise<string | null> {
  if (process.env.SEO_TG_CHAT) return process.env.SEO_TG_CHAT;
  const admins = (process.env.ADMIN_EMAILS ?? '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!admins.length) return null;
  const [subs] = await kv(['SMEMBERS', 'tg:users']);
  for (const sub of (subs as string[]) ?? []) {
    const [u] = await kv(['HGETALL', `u:${sub}`]);
    const p = pairs(u);
    if (p.tg && admins.includes((p.email ?? '').toLowerCase())) return p.tg;
  }
  return null;
}

/** Telegram принимает до 4096 знаков: режем по абзацам. */
function chunks(text: string, max = 3900) {
  const out: string[] = [];
  let cur = '';
  for (const part of text.split(/\n(?=\n)/)) {
    if (cur && (cur + '\n' + part).length > max) { out.push(cur); cur = part; }
    else cur = cur ? `${cur}\n${part}` : part;
    while (cur.length > max) { out.push(cur.slice(0, max)); cur = cur.slice(max); }
  }
  if (cur.trim()) out.push(cur);
  return out;
}

const plain = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

export async function collect() {
  return Promise.all(SITES.map(s => siteSnapshot(s)));
}

/**
 * Собрать данные, написать отчёт и (если send) отправить владельцу.
 * Возвращает отчёт и куда он ушёл.
 */
export async function runSeoReport({ deliver = true, force = false } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  if (deliver && !force) {
    const [already] = await kv(['GET', `seo:sent:${today}`]);
    if (already) return { skipped: 'already sent today' };
  }
  const snapshots = await collect();
  const [previous] = await kv(['GET', 'seo:last']);
  const report = await writeReport(snapshots, (previous as string | null) ?? null, today);
  const result: { report: string; sentTo?: string; parts?: number; error?: string } = { report };
  if (deliver) {
    const chat = await ownerChat();
    if (!chat) result.error = 'no owner chat: link Telegram on the site with an ADMIN_EMAILS account or set SEO_TG_CHAT';
    else {
      const parts = chunks(`SEO-отчёт MovieMood и Premiero, ${today}\n\n${report}`);
      for (const p of parts) await send(chat, plain(p));
      await kv(['SET', 'seo:last', `${today}\n${report}`], ['SET', `seo:sent:${today}`, '1', 'EX', 86400 * 3]);
      result.sentTo = 'owner';
      result.parts = parts.length;
    }
  }
  return result;
}
