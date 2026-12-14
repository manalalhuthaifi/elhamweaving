'use client';
import { useState } from 'react';
import { adm, errText } from '@/lib/admin-client';
import { fmtDate } from '@/lib/client';
import { Spinner } from '@/components/ui';
import { Card, Filter, Loading, STATUS, roleLabel, useLoad } from './common';

export function Letters() {
  const [st, setSt] = useState('pending');
  const { data, err, reload } = useLoad(() => adm<any>('letters', { qs: { status: st } }), [st]);
  return (
    <Card title="مراجعة رسائل الوفاء" actions={<Filter value={st} onChange={setSt} />}>
      {!data ? <Loading err={err} /> : data.letters.length === 0 ? <p className="py-6 text-center text-silver">لا توجد رسائل في هذه الحالة.</p> : (
        <ul className="grid gap-4 md:grid-cols-2">{data.letters.map((l: any) => <LetterRow key={l.id} l={l} onDone={reload} />)}</ul>
      )}
    </Card>
  );
}
function LetterRow({ l, onDone }: { l: any; onDone: () => void }) {
  const [text, setText] = useState(l.body);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  async function act(decision: string) {
    setBusy(decision); setErr('');
    try { await adm('letter-review', { body: { id: l.id, decision, body: text !== l.body ? text : undefined } }); onDone(); } catch (e) { setErr(errText(e)); } finally { setBusy(''); }
  }
  return (
    <li className="rounded-xl border border-silver/15 bg-white/[.03] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">{l.author_name}</span>
        <span className="text-silver">{l.participant ? `${roleLabel(l.participant.role)}${l.participant.class_name ? ` · ${l.participant.stage ?? ''} ${l.participant.class_name}` : ''}` : ''} · {fmtDate(l.created_at)}</span>
      </div>
      <textarea className="field min-h-[7rem] resize-y" value={text} onChange={(e) => setText(e.target.value)} aria-label="نص الرسالة" />
      <p className="mt-1 text-xs text-silver">{l.show_name ? 'وافقت على عرض الاسم' : 'لا تسمح بعرض الاسم (ستظهر باسم «مشاركة وفاء»)'} · {STATUS[l.status]}</p>
      {err && <p role="alert" className="mt-1 text-sm text-red-200">{err}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {l.status !== 'approved' && <button className="btn-primary btn-sm" disabled={!!busy} onClick={() => act('approve')}>{busy === 'approve' ? <Spinner /> : 'اعتماد ونشر'}</button>}
        {l.status !== 'rejected' && <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act('reject')}>{busy === 'reject' ? <Spinner /> : 'رفض'}</button>}
        {l.status !== 'pending' && <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act('pending')}>إعادة للمراجعة</button>}
      </div>
    </li>
  );
}

export function Drawings() {
  const [st, setSt] = useState('pending');
  const { data, err, reload } = useLoad(() => adm<any>('drawings', { qs: { status: st } }), [st]);
  return (
    <Card title="مراجعة رسومات ريشة وفاء" actions={<Filter value={st} onChange={setSt} />}>
      {!data ? <Loading err={err} /> : data.drawings.length === 0 ? <p className="py-6 text-center text-silver">لا توجد رسومات في هذه الحالة.</p> : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.drawings.map((d: any) => <DrawingRow key={d.id} d={d} onDone={reload} />)}</ul>
      )}
    </Card>
  );
}
function DrawingRow({ d, onDone }: { d: any; onDone: () => void }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  async function act(decision: string) {
    setBusy(decision); setErr('');
    try { await adm('drawing-review', { body: { id: d.id, decision } }); onDone(); } catch (e) { setErr(errText(e)); } finally { setBusy(''); }
  }
  return (
    <li className="overflow-hidden rounded-xl border border-silver/15 bg-white/[.03]">
      <a href={d.url} target="_blank" rel="noreferrer">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={d.url} alt={d.title} className="aspect-[4/3] w-full bg-black/30 object-contain" loading="lazy" /></a>
      <div className="p-3">
        <p className="font-bold">{d.title}</p>
        <p className="text-sm text-silver">{d.author_name}{d.class_label ? ` · ${d.class_label}` : ''} · {fmtDate(d.created_at)}</p>
        {d.description && <p className="mt-1 text-sm">{d.description}</p>}
        <p className="mt-1 text-xs text-silver">{d.show_name ? 'وافقت على عرض الاسم' : 'لا تسمح بعرض الاسم'} · {STATUS[d.status]}</p>
        {err && <p role="alert" className="mt-1 text-sm text-red-200">{err}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          {d.status !== 'approved' && <button className="btn-primary btn-sm" disabled={!!busy} onClick={() => act('approve')}>{busy === 'approve' ? <Spinner /> : 'اعتماد'}</button>}
          {d.status !== 'rejected' && <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act('reject')}>رفض</button>}
          {d.status !== 'pending' && <button className="btn-ghost btn-sm" disabled={!!busy} onClick={() => act('pending')}>للمراجعة</button>}
        </div>
      </div>
    </li>
  );
}
