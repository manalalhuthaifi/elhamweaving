import { handler, json, fail, body, authParticipant, isUuid } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const POST = handler(async (req, db) => {
  const b = await body(req);
  const p = await authParticipant(db, b.id, b.token);
  const list = Array.isArray(b.results) ? b.results.slice(0, 40) : [];
  const results = list
    .filter((x: any) => isUuid(x?.q))
    .map((x: any) => ({ q: x.q, ok: x.ok === true, tries: Math.max(1, Math.min(20, Number(x.tries) || 1)) }));
  if (results.length < 1) return fail('no_results');
  const score = results.filter((x: any) => x.ok).length;
  const r = await db.rpc('finish_challenge', { p_participant: p.id, p_score: score, p_total: results.length, p_answers: results });
  return json({ score, total: results.length, ...r });
});
