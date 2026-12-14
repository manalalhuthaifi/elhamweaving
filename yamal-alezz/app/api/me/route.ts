import { handler, json, body, authParticipant } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const POST = handler(async (req, db) => {
  const b = await body(req);
  const p = await authParticipant(db, b.id, b.token);
  const st = await db.rpc<any>('participant_status', { p_participant: p.id });
  const eligible = (st.participations as any[]).some((x) => x.status === 'approved' && x.counted);
  return json({ participant: { id: p.id, name: p.name, role: p.role, stage: p.stage, class_name: p.class_name, consent_show: p.consent_show }, ...st, eligible });
});
