import { handler, json, fail, body, rateLimit } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const POST = handler(async (req, db) => {
  rateLimit(req, 'admin-login', 20, 10 * 60_000);
  const b = await body(req);
  if (typeof b.email !== 'string' || typeof b.password !== 'string') return fail('bad_request');
  const token = await db.adminLogin(b.email, b.password);
  if (!token) return fail('invalid_credentials', 401);
  return json({ token });
});
