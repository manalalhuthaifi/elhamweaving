import { handler, json, fail, body, authParticipant } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const POST = handler(async (req, db) => {
  const b = await body(req);
  const p = await authParticipant(db, b.id, b.token);
  const [self] = await db.select('settings', { eq: { key: 'certificates_self' } });
  const st = await db.rpc<any>('participant_status', { p_participant: p.id });
  const eligible = (st.participations as any[]).some((x) => x.status === 'approved' && x.counted);
  if (!eligible) return fail('not_eligible', 403);
  if (self && self.value === false && !st.certificate) return fail('self_disabled', 403);
  const serial = await db.rpc<string>('issue_certificate', { p_participant: p.id, p_by: 'self' });
  return json({ serial, name: p.name, role: p.role, stage: p.stage, class_name: p.class_name, date: new Date().toISOString() });
});
