import { handler, json, fail, body, authParticipant, isUuid } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const POST = handler(async (req, db) => {
  const b = await body(req);
  const p = await authParticipant(db, b.id, b.token);
  if (!isUuid(b.drawing)) return fail('bad_id');
  const [d] = await db.select('drawings', { eq: { id: b.drawing, participant_id: p.id } });
  if (!d) return fail('not_found', 404);
  const f = await db.storage.get('submissions', d.storage_path);
  if (!f) return fail('file_missing', 409);
  const r = await db.rpc('complete_drawing', { p_id: b.drawing, p_participant: p.id });
  return json(r);
});
