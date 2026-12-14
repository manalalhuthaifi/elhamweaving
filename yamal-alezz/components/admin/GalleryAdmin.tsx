'use client';
import { useState } from 'react';
import { adm, errText } from '@/lib/admin-client';
import { uploadWithTicket } from '@/lib/realtime';
import { compressImage } from '@/lib/image';
import { Spinner, Modal } from '@/components/ui';
import { Card, Loading, useLoad } from './common';

const KIND: Record<string, string> = { image: 'صورة', video: 'فيديو', initiative: 'شاهد مبادرة' };
type Item = { id?: string; kind: string; title: string; caption: string; media_path: string; external_url: string; sort_order: number; published: boolean; url?: string | null };
const blank = (): Item => ({ kind: 'image', title: '', caption: '', media_path: '', external_url: '', sort_order: 0, published: true });

export function GalleryAdmin() {
  const { data, err, reload } = useLoad(() => adm<any>('gallery'));
  const [edit, setEdit] = useState<Item | null>(null);
  if (!data) return <Loading err={err} />;
  return (
    <Card title={`معرض الاعتزاز (${data.items.length})`} actions={<button className="btn-primary btn-sm" onClick={() => setEdit(blank())}>إضافة محتوى</button>}>
      <p className="mb-3 text-sm text-silver">تظهر هنا محتويات المعرض التي تضيفينها (صور، فيديو، شواهد مبادرات). رسائل الوفاء والرسومات المعتمدة تُضاف للمعرض تلقائيًا.</p>
      {data.items.length === 0 ? <p className="py-6 text-center text-silver">لم يُضف أي محتوى بعد.</p> : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((i: any) => (
            <li key={i.id} className="overflow-hidden rounded-xl border border-silver/15 bg-white/[.03]">
              {i.kind === 'image' && i.url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={i.url} alt={i.title} className="aspect-video w-full object-cover" loading="lazy" />}
              {i.kind === 'video' && <div className="grid aspect-video place-items-center bg-black/30 text-silver">فيديو</div>}
              <div className="p-3">
                <p className="font-bold">{i.title}</p>
                <p className="text-xs text-silver">{KIND[i.kind]} · {i.published ? 'منشور' : 'مخفي'} · الترتيب {i.sort_order}</p>
                <div className="mt-2 flex gap-2">
                  <button className="btn-ghost btn-sm" onClick={() => setEdit({ id: i.id, kind: i.kind, title: i.title, caption: i.caption ?? '', media_path: i.media_path ?? '', external_url: i.external_url ?? '', sort_order: i.sort_order, published: i.published, url: i.url })}>تعديل</button>
                  <button className="btn-ghost btn-sm" onClick={async () => { if (confirm('حذف هذا المحتوى؟')) { try { await adm('gallery-delete', { body: { id: i.id } }); reload(); } catch (e) { alert(errText(e)); } } }}>حذف</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} label="محرر المحتوى">{edit && <Editor it={edit} onSaved={() => { setEdit(null); reload(); }} />}</Modal>
    </Card>
  );
}

function Editor({ it: init, onSaved }: { it: Item; onSaved: () => void }) {
  const [it, setIt] = useState(init);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const set = (p: Partial<Item>) => setIt((x) => ({ ...x, ...p }));

  async function pick(f?: File) {
    if (!f) return;
    setErr('');
    try {
      setBusy('جارٍ الرفع…');
      let blob: Blob = f, mime = f.type, ext = (f.name.split('.').pop() ?? '').toLowerCase();
      if (/^image\//.test(f.type)) { const c = await compressImage(f); blob = c.blob; mime = c.mime; ext = 'jpg'; }
      else if (!/^video\/(mp4|webm|quicktime)$/.test(f.type)) throw new Error('bad_type');
      else if (f.size > 48 * 1024 * 1024) throw new Error('حجم الفيديو أكبر من ٤٨ ميجابايت، استخدمي رابط يوتيوب أو فيميو.');
      const r = await adm<{ path: string; ticket: any }>('gallery-init', { body: { ext } });
      await uploadWithTicket(r.ticket, blob, mime);
      set({ media_path: r.path, url: URL.createObjectURL(blob), kind: /^video/.test(mime) ? 'video' : it.kind === 'video' ? 'image' : it.kind });
    } catch (e: any) { setErr(e?.message && /[؀-ۿ]/.test(e.message) ? e.message : 'تعذّر رفع الملف (الصيغ: JPG/PNG/WEBP/MP4/WEBM).'); } finally { setBusy(''); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy('جارٍ الحفظ…'); setErr('');
    try { await adm('gallery-save', { body: { ...it, caption: it.caption, url: undefined } }); onSaved(); } catch (x) { setErr(errText(x)); } finally { setBusy(''); }
  }
  return (
    <form onSubmit={save} className="space-y-3">
      <h2 className="text-xl font-bold">{it.id ? 'تعديل محتوى' : 'إضافة محتوى'}</h2>
      <div><label className="label">النوع</label><select className="field" value={it.kind} onChange={(e) => set({ kind: e.target.value })}>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <div><label className="label">العنوان</label><input className="field" value={it.title} onChange={(e) => set({ title: e.target.value })} maxLength={120} required /></div>
      <div><label className="label">الوصف (اختياري)</label><textarea className="field" rows={2} value={it.caption} onChange={(e) => set({ caption: e.target.value })} maxLength={400} /></div>
      <div>
        <label className="label">ملف (صورة أو فيديو)</label>
        <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" onChange={(e) => pick(e.target.files?.[0])} className="field" />
        {it.media_path && <p className="mt-1 text-xs text-silver">تم رفع ملف ✓ {it.url && it.kind !== 'video' && /* eslint-disable-next-line @next/next/no-img-element */ <img src={it.url} alt="" className="mt-2 h-24 rounded" />}</p>}
      </div>
      <div><label className="label">أو رابط فيديو (YouTube / Vimeo / ملف https)</label><input dir="ltr" className="field" value={it.external_url} onChange={(e) => set({ external_url: e.target.value })} placeholder="https://" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">الترتيب (الأكبر أولًا)</label><input type="number" className="field" value={it.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) })} /></div>
        <label className="mt-7 flex items-center gap-2"><input type="checkbox" checked={it.published} onChange={(e) => set({ published: e.target.checked })} className="accent-[#b9c5c2]" />منشور</label>
      </div>
      {err && <p role="alert" className="rounded-lg border border-red-300/30 bg-red-900/20 px-3 py-2 text-sm text-red-100">{err}</p>}
      <button className="btn-primary" disabled={!!busy}>{busy ? <><Spinner /> {busy}</> : 'حفظ'}</button>
    </form>
  );
}
