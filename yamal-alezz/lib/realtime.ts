'use client';
/**
 * اشتراك Supabase Realtime في الجداول العامة فقط (قطع الخريطة، الإعدادات، جدار الوفاء، معرض الرسومات).
 * عند أي تغيير تُعاد قراءة الحالة العامة من الخادم؛ ويوجد استعلام دوري احتياطي في usePlatformState.
 */
let client: any = null;

export function subscribeTables(tables: string[], onChange: () => void): () => void {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return () => {};
  let cancelled = false;
  let channel: any = null;
  import('@supabase/supabase-js').then(({ createClient }) => {
    if (cancelled) return;
    client ||= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, realtime: { params: { eventsPerSecond: 5 } } });
    channel = client.channel('ezz-' + Math.random().toString(36).slice(2));
    for (const t of tables) channel.on('postgres_changes', { event: '*', schema: 'public', table: t }, () => onChange());
    channel.subscribe();
  });
  return () => {
    cancelled = true;
    if (channel && client) client.removeChannel(channel);
  };
}

/** يرفع ملفًا مباشرة إلى Storage عبر تذكرة موقّعة أصدرها الخادم (لتجاوز حد حجم طلبات Vercel) */
export async function uploadWithTicket(ticket: any, file: Blob, contentType: string): Promise<void> {
  if (ticket.mode === 'dev') {
    const r = await fetch(ticket.url, { method: 'PUT', body: file, headers: { 'Content-Type': contentType } });
    if (!r.ok) throw new Error('upload_failed');
    return;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const { createClient } = await import('@supabase/supabase-js');
  const c = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const r = await c.storage.from(ticket.bucket).uploadToSignedUrl(ticket.path, ticket.token, file, { contentType, upsert: true });
  if (r.error) throw new Error(r.error.message);
}
