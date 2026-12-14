import { handler, json, fail, body, authParticipant, clean, cleanMultiline, rateLimit } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

const MIMES = ['image/jpeg', 'image/png', 'image/webp'];

export const POST = handler(async (req, db) => {
  rateLimit(req, 'drawing', 120, 10 * 60_000);
  const b = await body(req);
  const p = await authParticipant(db, b.id, b.token);
  const [open] = await db.select('settings', { eq: { key: 'drawings_open' } });
  if (open && open.value === false) return fail('closed', 403);
  const title = clean(b.title, 100);
  if (title.length < 2) return fail('title_required');
  if (!MIMES.includes(b.mime)) return fail('bad_type');
  if (!(Number(b.size) > 0 && Number(b.size) <= 12 * 1024 * 1024)) return fail('too_large');
  const mine = await db.select('drawings', { eq: { participant_id: p.id }, columns: 'id' });
  if (mine.length >= 6) return fail('limit_reached', 429);
  const r = await db.rpc<{ id: string; path: string }>('begin_drawing', {
    p_participant: p.id, p_title: title, p_desc: cleanMultiline(b.description, 300), p_show: b.show === true, p_mime: b.mime,
  });
  const ticket = await db.storage.createUpload('submissions', r.path);
  return json({ id: r.id, ticket });
});
