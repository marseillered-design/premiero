import { connection, type NextRequest } from 'next/server';
import { hasKv } from '@/lib/kv';
import { hasTelegram } from '@/lib/telegram';
import { collect, hasClaude, runSeoReport } from '@/lib/seo-report';

export const maxDuration = 900;

/**
 * Еженедельный SEO-отчёт владельцу (edge-worker.js → крон по понедельникам, 06:00 UTC).
 * Только с CRON_SECRET. Для проверки вручную:
 *   ?data=1  — только данные Search Console, без Claude и без отправки
 *   ?dry=1   — написать отчёт и вернуть его, не отправляя
 *   ?force=1 — отправить, даже если сегодня уже отправляли
 */
export async function GET(req: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ error: 'unauthorized' }, { status: 401 });
  const q = req.nextUrl.searchParams;
  try {
    if (q.has('data')) return Response.json(await collect());
    if (!hasClaude()) return Response.json({ skipped: 'ANTHROPIC_API_KEY not set' });
    const deliver = !q.has('dry');
    if (deliver && (!hasKv() || !hasTelegram())) return Response.json({ skipped: 'Redis or Telegram not configured' });
    return Response.json(await runSeoReport({ deliver, force: q.has('force') }));
  } catch (e) {
    console.error('seo report', e);
    return Response.json({ error: String(e).slice(0, 500) }, { status: 500 });
  }
}
