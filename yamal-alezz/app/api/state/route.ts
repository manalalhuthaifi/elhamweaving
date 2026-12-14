import { handler, json } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const GET = handler(async (_req, db) => {
  return json(await db.rpc('public_state'));
});
