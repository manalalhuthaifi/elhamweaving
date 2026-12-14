import { handler, json, fail, body, authParticipant, cleanMultiline, rateLimit } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const GET = handler(async (req, db) => {
  const u = new URL(req.url);
  const limit = Math.max(1, Math.min(200, Number(u.searchParams.get('limit')) || 100));
  const rows = await db.select('wall_letters', { order: ['created_at', false], limit });
  return json({ letters: rows });
});

export const POST = handler(async (req, db) => {
  rateLimit(req, 'letters', 200, 10 * 60_000);
  const b = await body(req);
  if (b.hp) return fail('invalid');
  const p = await authParticipant(db, b.id, b.token);
  const [open] = await db.select('settings', { eq: { key: 'letters_open' } });
  if (open && open.value === false) return fail('closed', 403);
  const text = cleanMultiline(b.body, 600);
  if (text.length < 5) return fail('too_short');
  const mine = await db.select('letters', { eq: { participant_id: p.id }, columns: 'id' });
  if (mine.length >= 10) return fail('limit_reached', 429);
  const id = await db.rpc<string>('submit_letter', { p_participant: p.id, p_body: text, p_show: b.show === true });
  return json({ id, status: 'pending' });
});
