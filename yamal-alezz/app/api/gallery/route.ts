import { handler, json } from '@/lib/server/util';
export const dynamic = 'force-dynamic';

export const GET = handler(async (_req, db) => {
  const [items, letters, drawings] = await Promise.all([
    db.select('gallery_items', { eq: { published: true }, order: ['sort_order', true], limit: 300 }),
    db.select('wall_letters', { order: ['created_at', false], limit: 200 }),
    db.select('wall_drawings', { order: ['created_at', false], limit: 300 }),
  ]);
  return json({
    items: items.map((i: any) => ({ ...i, url: i.media_path ? db.storage.publicUrl('published', i.media_path) : i.external_url })),
    letters,
    drawings: drawings.map((d: any) => ({ ...d, url: db.storage.publicUrl('published', d.image_path) })),
  });
});
