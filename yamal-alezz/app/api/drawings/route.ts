import { handler, json } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const GET = handler(async (_req, db) => {
  const rows = await db.select('wall_drawings', { order: ['created_at', false], limit: 300 });
  return json({ drawings: rows.map((d: any) => ({ ...d, url: db.storage.publicUrl('published', d.image_path) })) });
});
