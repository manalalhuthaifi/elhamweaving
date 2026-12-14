import { handler, json, fail, body, isUuid, rateLimit } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const POST = handler(async (req, db) => {
  rateLimit(req, 'check', 1500, 10 * 60_000);
  const b = await body(req);
  if (!isUuid(b.id)) return fail('bad_id');
  const rows = await db.select('questions', { eq: { id: b.id, active: true } });
  const q = rows[0];
  if (!q) return fail('not_found', 404);
  const p = q.payload;
  let correct = false;
  const r = b.response;
  if (q.type === 'mcq') correct = typeof r === 'string' && r === p.answer;
  else if (q.type === 'tf') correct = typeof r === 'boolean' && r === p.answer;
  else if (q.type === 'match') {
    correct = Array.isArray(r) && r.length === p.pairs.length && p.pairs.every((x: any) => r.some((y: any) => y?.img === x.img && y?.label === x.label));
  } else if (q.type === 'order') {
    correct = Array.isArray(r) && r.length === p.items.length && p.items.every((v: string, i: number) => r[i] === v);
  }
  return json({ correct, explanation: q.explanation });
});
