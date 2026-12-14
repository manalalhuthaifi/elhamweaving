import { handler, json, fail, body, clean, rateLimit, newToken, sha256 } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

const STAGES = ['الأول المتوسط', 'الثاني المتوسط', 'الثالث المتوسط'];
const ROLES = ['student', 'family', 'staff'];

export const POST = handler(async (req, db) => {
  rateLimit(req, 'register', 300, 10 * 60_000);
  const b = await body(req);
  if (b.hp) return fail('invalid');
  const name = clean(b.name, 80);
  const role = String(b.role);
  if (name.length < 2) return fail('name_required');
  if (!ROLES.includes(role)) return fail('role_invalid');
  let stage: string | null = null;
  let cls: string | null = null;
  if (role === 'student') {
    stage = clean(b.stage, 30);
    cls = clean(b.class_name, 12);
    if (!STAGES.includes(stage)) return fail('stage_required');
    if (!cls) return fail('class_required');
  }
  const token = newToken();
  const id = await db.rpc<string>('register_participant', {
    p_name: name, p_role: role, p_stage: stage, p_class: cls, p_consent: b.consent === true, p_token_hash: sha256(token),
  });
  return json({ id, token });
});
