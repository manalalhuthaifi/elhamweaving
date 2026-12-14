'use client';
import { useState } from 'react';
import { adm, errText } from '@/lib/admin-client';
import { CUTOUT_LABEL } from '@/lib/types';
import { Spinner, Modal } from '@/components/ui';
import { Card, Loading, useLoad } from './common';

const TYPES: Record<string, string> = { mcq: 'اختيار من متعدد', tf: 'صح / خطأ', match: 'مطابقة صور', order: 'ترتيب' };
const CATS: Record<string, string> = { ksa: 'المملكة', history: 'التاريخ الوطني', etizaz: 'برنامج اعتزاز', soldiers: 'جهود الجنود', responsibility: 'المسؤولية الوطنية', security: 'حماية أمن الوطن', general: 'عام' };

interface Q { id?: string; type: string; category: string; prompt: string; options: string[]; answer: string; tf: boolean; pairs: { img: string; label: string }[]; items: string[]; explanation: string; source: string; verified: boolean; active: boolean; sort_order: number }
const blank = (): Q => ({ type: 'mcq', category: 'ksa', prompt: '', options: ['', '', '', ''], answer: '', tf: true, pairs: [{ img: 'helmet', label: '' }, { img: 'shield', label: '' }], items: ['', '', ''], explanation: '', source: '', verified: false, active: false, sort_order: 0 });
const fromRow = (r: any): Q => ({ ...blank(), id: r.id, type: r.type, category: r.category, prompt: r.prompt, explanation: r.explanation ?? '', source: r.source ?? '', verified: !!r.verified, active: !!r.active, sort_order: r.sort_order ?? 0,
  options: r.payload?.options ?? ['', '', '', ''], answer: typeof r.payload?.answer === 'string' ? r.payload.answer : '', tf: r.payload?.answer === true || r.payload?.answer === undefined ? r.payload?.answer !== false : false, pairs: r.payload?.pairs ?? blank().pairs, items: r.payload?.items ?? ['', '', ''] });

export function Questions() {
  const { data, err, reload } = useLoad(() => adm<any>('questions'));
  const [edit, setEdit] = useState<Q | null>(null);
  if (!data) return <Loading err={err} />;
  const qs: any[] = data.questions;
  return (
    <Card title={`أسئلة تحدي الاعتزاز (${qs.length})`} actions={<button className="btn-primary btn-sm" onClick={() => setEdit(blank())}>إضافة سؤال</button>}>
      <p className="mb-3 text-sm text-silver">لا يظهر السؤال للمشاركات إلا إذا كان «مفعّلًا»، ولا يُفعَّل إلا بعد توثيق صحته وكتابة مصدر التحقق.</p>
      <ul className="divide-y divide-silver/10">
        {qs.map((q) => (
          <li key={q.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{q.prompt}</p>
              <p className="text-xs text-silver">{TYPES[q.type]} · {CATS[q.category] ?? q.category} · {q.active ? 'مفعّل' : 'غير مفعّل'} · {q.verified ? 'موثّق' : 'غير موثّق'}</p>
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost btn-sm" onClick={() => setEdit(fromRow(q))}>تعديل</button>
              <button className="btn-ghost btn-sm" onClick={async () => { if (confirm('حذف هذا السؤال نهائيًا؟')) { try { await adm('question-delete', { body: { id: q.id } }); reload(); } catch (e) { alert(errText(e)); } } }}>حذف</button>
            </div>
          </li>
        ))}
      </ul>
      <Modal open={!!edit} onClose={() => setEdit(null)} label="محرر السؤال" wide>{edit && <Editor q={edit} onSaved={() => { setEdit(null); reload(); }} />}</Modal>
    </Card>
  );
}

function Editor({ q: init, onSaved }: { q: Q; onSaved: () => void }) {
  const [q, setQ] = useState<Q>(init);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (p: Partial<Q>) => setQ((x) => ({ ...x, ...p }));
  const arr = (k: 'options' | 'items', i: number, v: string) => set({ [k]: q[k].map((x, j) => (j === i ? v : x)) } as any);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr('');
    const b: any = { id: q.id, type: q.type, category: q.category, prompt: q.prompt, explanation: q.explanation, source: q.source, verified: q.verified, active: q.active, sort_order: q.sort_order };
    if (q.type === 'mcq') { b.options = q.options; b.answer = q.answer; }
    if (q.type === 'tf') b.answer = q.tf;
    if (q.type === 'match') b.pairs = q.pairs;
    if (q.type === 'order') b.items = q.items;
    try { await adm('question-save', { body: b }); onSaved(); } catch (x) { setErr(errText(x)); } finally { setBusy(false); }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <h2 className="text-xl font-bold">{q.id ? 'تعديل سؤال' : 'سؤال جديد'}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">نوع السؤال</label><select className="field" value={q.type} onChange={(e) => set({ type: e.target.value })} disabled={!!q.id}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        <div><label className="label">التصنيف</label><select className="field" value={q.category} onChange={(e) => set({ category: e.target.value })}>{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      <div><label className="label">نص السؤال</label><textarea className="field" rows={2} value={q.prompt} onChange={(e) => set({ prompt: e.target.value })} maxLength={300} required /></div>

      {q.type === 'mcq' && (
        <fieldset className="space-y-2"><legend className="label">الخيارات (حدّدي الصحيح)</legend>
          {q.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <input type="radio" name="ans" aria-label={`الخيار ${i + 1} صحيح`} checked={!!o && q.answer === o} onChange={() => set({ answer: o })} disabled={!o} className="h-4 w-4 accent-[#b9c5c2]" />
              <input className="field" value={o} onChange={(e) => { const old = q.options[i]; arr('options', i, e.target.value); if (q.answer === old) set({ answer: e.target.value }); }} placeholder={`الخيار ${i + 1}`} />
            </div>
          ))}
          <div className="flex gap-2">
            {q.options.length < 6 && <button type="button" className="btn-ghost btn-sm" onClick={() => set({ options: [...q.options, ''] })}>إضافة خيار</button>}
            {q.options.length > 2 && <button type="button" className="btn-ghost btn-sm" onClick={() => set({ options: q.options.slice(0, -1), answer: q.options.slice(0, -1).includes(q.answer) ? q.answer : '' })}>حذف الأخير</button>}
          </div>
        </fieldset>
      )}
      {q.type === 'tf' && (
        <div className="flex gap-3">{[true, false].map((v) => <label key={String(v)} className="flex items-center gap-2"><input type="radio" name="tf" checked={q.tf === v} onChange={() => set({ tf: v })} className="accent-[#b9c5c2]" />{v ? 'العبارة صحيحة' : 'العبارة خاطئة'}</label>)}</div>
      )}
      {q.type === 'match' && (
        <fieldset className="space-y-2"><legend className="label">أزواج (صورة ← اسمها)</legend>
          {q.pairs.map((p, i) => (
            <div key={i} className="grid grid-cols-2 gap-2">
              <select className="field" value={p.img} onChange={(e) => set({ pairs: q.pairs.map((x, j) => (j === i ? { ...x, img: e.target.value } : x)) })}>{Object.entries(CUTOUT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              <input className="field" value={p.label} onChange={(e) => set({ pairs: q.pairs.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} placeholder="الاسم الصحيح" />
            </div>
          ))}
          <div className="flex gap-2">
            {q.pairs.length < 6 && <button type="button" className="btn-ghost btn-sm" onClick={() => set({ pairs: [...q.pairs, { img: Object.keys(CUTOUT_LABEL).find((k) => !q.pairs.some((p) => p.img === k)) ?? 'map', label: '' }] })}>إضافة زوج</button>}
            {q.pairs.length > 2 && <button type="button" className="btn-ghost btn-sm" onClick={() => set({ pairs: q.pairs.slice(0, -1) })}>حذف الأخير</button>}
          </div>
        </fieldset>
      )}
      {q.type === 'order' && (
        <fieldset className="space-y-2"><legend className="label">العناصر بالترتيب الصحيح (من الأول إلى الأخير)</legend>
          {q.items.map((o, i) => <input key={i} className="field" value={o} onChange={(e) => arr('items', i, e.target.value)} placeholder={`العنصر ${i + 1}`} />)}
          <div className="flex gap-2">
            {q.items.length < 8 && <button type="button" className="btn-ghost btn-sm" onClick={() => set({ items: [...q.items, ''] })}>إضافة عنصر</button>}
            {q.items.length > 3 && <button type="button" className="btn-ghost btn-sm" onClick={() => set({ items: q.items.slice(0, -1) })}>حذف الأخير</button>}
          </div>
        </fieldset>
      )}

      <div><label className="label">التوضيح الذي يظهر عند الخطأ</label><textarea className="field" rows={2} value={q.explanation} onChange={(e) => set({ explanation: e.target.value })} maxLength={400} /></div>
      <div className="rounded-xl border border-silver/20 bg-white/[.04] p-3">
        <label className="label">مصدر التحقق من صحة المعلومة (إلزامي للتفعيل)</label>
        <input className="field" value={q.source} onChange={(e) => set({ source: e.target.value })} maxLength={200} placeholder="مثال: موسوعة الجهة الرسمية، أو الموقع الرسمي للبرنامج" />
        <div className="mt-3 flex flex-wrap gap-5">
          <label className="flex items-center gap-2"><input type="checkbox" checked={q.verified} onChange={(e) => set({ verified: e.target.checked, active: e.target.checked ? q.active : false })} className="accent-[#b9c5c2]" />تحققتُ من صحة المعلومة</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={q.active} onChange={(e) => set({ active: e.target.checked })} className="accent-[#b9c5c2]" />مفعّل (يظهر للمشاركات)</label>
        </div>
      </div>
      {err && <p role="alert" className="rounded-lg border border-red-300/30 bg-red-900/20 px-3 py-2 text-sm text-red-100">{err}</p>}
      <button className="btn-primary" disabled={busy}>{busy ? <Spinner /> : 'حفظ السؤال'}</button>
    </form>
  );
}
