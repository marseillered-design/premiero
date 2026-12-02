/*
 * Данные Google Search Console для еженедельного SEO-отчёта (src/lib/seo-report.ts).
 *
 * Доступ: на Cloud Run сервер берёт ключ у своего служебного аккаунта
 * (832444804335-compute@developer.gserviceaccount.com) — этот адрес добавлен пользователем
 * «только чтение» в оба ресурса Search Console. Ключей в переменных не нужно.
 * Для проверки на своём компьютере можно положить готовый ключ в GSC_ACCESS_TOKEN.
 */

const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';
const API = 'https://searchconsole.googleapis.com';

async function accessToken(): Promise<string> {
  if (process.env.GSC_ACCESS_TOKEN) return process.env.GSC_ACCESS_TOKEN;
  const res = await fetch(
    `http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token?scopes=${encodeURIComponent(SCOPE)}`,
    { headers: { 'Metadata-Flavor': 'Google' }, cache: 'no-store' },
  );
  if (!res.ok) throw new Error(`metadata token ${res.status}`);
  return ((await res.json()) as { access_token: string }).access_token;
}

async function call<T>(token: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Search Console ${res.status} ${path}: ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as T;
}

interface Row { keys?: string[]; clicks: number; impressions: number; ctr: number; position: number }

const day = (d: Date) => d.toISOString().slice(0, 10);
const shift = (d: Date, days: number) => new Date(d.getTime() + days * 864e5);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Строка для отчёта: клики, показы, CTR в процентах, средняя позиция. */
const brief = (r: Row) => ({ clicks: r.clicks, impressions: r.impressions, ctr: r1(r.ctr * 100), position: r1(r.position) });

/** Сводка по одному ресурсу: недели, страницы, запросы, страны, карты сайта, проверка выпавших страниц. */
export async function siteSnapshot(site: string, now = new Date()) {
  const token = await accessToken();
  const enc = encodeURIComponent(site);
  // Свежие дни в Search Console неполные: неделя заканчивается три дня назад
  const end = shift(now, -3);
  const weekA = { startDate: day(shift(end, -6)), endDate: day(end) };
  const weekB = { startDate: day(shift(end, -13)), endDate: day(shift(end, -7)) };
  const query = (range: { startDate: string; endDate: string }, dimensions: string[], rowLimit = 250) =>
    call<{ rows?: Row[] }>(token, `/webmasters/v3/sites/${enc}/searchAnalytics/query`, { ...range, dimensions, rowLimit, dataState: 'all' })
      .then(r => r.rows ?? []);

  const [daily, pagesA, pagesB, queriesA, countriesA, devicesA, sitemaps] = await Promise.all([
    query({ startDate: day(shift(end, -27)), endDate: day(end) }, ['date']),
    query(weekA, ['page'], 500),
    query(weekB, ['page'], 500),
    query(weekA, ['query'], 500),
    query(weekA, ['country'], 10),
    query(weekA, ['device'], 5),
    call<{ sitemap?: { path: string; lastSubmitted?: string; lastDownloaded?: string; isPending?: boolean; errors?: string; warnings?: string; contents?: { type: string; submitted?: string; indexed?: string }[] }[] }>(
      token, `/webmasters/v3/sites/${enc}/sitemaps`,
    ).then(r => r.sitemap ?? []).catch(e => [{ path: 'error', errors: String(e) }]),
  ]);

  const sum = (rows: Row[]) => {
    const clicks = rows.reduce((s, r) => s + r.clicks, 0);
    const impressions = rows.reduce((s, r) => s + r.impressions, 0);
    return { clicks, impressions, ctr: impressions ? r1((clicks / impressions) * 100) : 0 };
  };
  const inWeek = (rows: Row[], w: { startDate: string; endDate: string }) =>
    rows.filter(r => r.keys![0] >= w.startDate && r.keys![0] <= w.endDate);

  // Страницы: что выросло и что просело сильнее всего между неделями
  const before = new Map(pagesB.map(r => [r.keys![0], r]));
  const after = new Map(pagesA.map(r => [r.keys![0], r]));
  const urls = new Set([...before.keys(), ...after.keys()]);
  const change = [...urls].map(url => ({
    url,
    clicksNow: after.get(url)?.clicks ?? 0,
    clicksBefore: before.get(url)?.clicks ?? 0,
    impressionsNow: after.get(url)?.impressions ?? 0,
    impressionsBefore: before.get(url)?.impressions ?? 0,
  }));
  const byDelta = (a: typeof change[number]) => a.clicksNow - a.clicksBefore || a.impressionsNow - a.impressionsBefore;
  const risers = [...change].sort((a, b) => byDelta(b) - byDelta(a)).filter(c => byDelta(c) > 0).slice(0, 10);
  const fallers = [...change].sort((a, b) => byDelta(a) - byDelta(b)).filter(c => byDelta(c) < 0).slice(0, 10);

  // Запросы, где сайт уже виден, но кликают мало: позиция 4–20 или низкий CTR при заметных показах
  const opportunities = queriesA
    .filter(r => r.impressions >= 20 && r.position >= 4 && r.position <= 20)
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, 20)
    .map(r => ({ query: r.keys![0], ...brief(r) }));

  // Проверка индексации у страниц, которые просели сильнее всего (не больше 5 — у API дневной лимит)
  const inspected = await Promise.all(fallers.slice(0, 5).map(f =>
    call<{ inspectionResult?: { indexStatusResult?: { verdict?: string; coverageState?: string; lastCrawlTime?: string; googleCanonical?: string; userCanonical?: string } } }>(
      token, '/v1/urlInspection/index:inspect', { inspectionUrl: f.url, siteUrl: site },
    ).then(r => ({ url: f.url, ...r.inspectionResult?.indexStatusResult }))
      .catch(e => ({ url: f.url, error: String(e).slice(0, 200) })),
  ));

  return {
    site,
    weeks: { thisWeek: { ...weekA, ...sum(pagesA) }, previousWeek: { ...weekB, ...sum(pagesB) } },
    // по дням за 4 недели; внутри недели — сумма по дням, а не по страницам, поэтому может слегка отличаться
    daily: daily.map(r => ({ date: r.keys![0], clicks: r.clicks, impressions: r.impressions, position: r1(r.position) })),
    dailyTotalsThisWeek: sum(inWeek(daily, weekA)),
    topPages: pagesA.slice(0, 15).map(r => ({ url: r.keys![0], ...brief(r) })),
    risers,
    fallers,
    topQueries: queriesA.slice(0, 25).map(r => ({ query: r.keys![0], ...brief(r) })),
    opportunities,
    countries: countriesA.map(r => ({ country: r.keys![0], ...brief(r) })),
    devices: devicesA.map(r => ({ device: r.keys![0], ...brief(r) })),
    sitemaps,
    inspectedFallers: inspected,
  };
}

export type SiteSnapshot = Awaited<ReturnType<typeof siteSnapshot>>;
