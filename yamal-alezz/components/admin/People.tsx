'use client';
import { useMemo, useState } from 'react';
import { adm, errText } from '@/lib/admin-client';
import { fmtDate, toArabicDigits as ar } from '@/lib/client';
import { Spinner } from '@/components/ui';
import { Card, Loading, roleLabel, useLoad } from './common';
import { usePlatform } from '@/components/PlatformProvider';

export function People() {
  const { data, err, reload } = useLoad(() => adm<any>('participants'));
  const { settings } = usePlatform();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const list: any[] = useMemo(() => (data?.participants ?? []).filter((p: any) => !q || `${p.name} ${p.stage ?? ''} ${p.class_name ?? ''}`.includes(q)), [data, q]);
  if (!data) return <Loading err={err} />;

  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  async function issue(ids: string[]) {
    if (!ids.length) return;
    setBusy('cert'); setMsg('');
    try {
      const r = await adm<any>('certificate-issue', { body: { ids } });
      const { certificatesToPdf } = await import('@/lib/certificate');
      await certificatesToPdf(r.certificates.map((c: any) => ({ ...c, serial: c.serial, school: settings.school_name, campaign: settings.campaign_name, program: settings.program_name, supervisors: settings.supervisors })), ids.length === 1 ? `certificate-${r.certificates[0]?.serial}.pdf` : `certificates-${ids.length}.pdf`);
      reload();
    } catch (e) { setMsg(errText(e)); } finally { setBusy(''); }
  }
  async function del(p: any) {
    if (!confirm(`حذف «${p.name}» وكل مشاركاتها وملفاتها نهائيًا؟`)) return;
    try { await adm('participant-delete', { body: { id: p.id } }); reload(); } catch (e) { setMsg(errText(e)); }
  }
  async function nameOk(p: any) {
    try { await adm('name-approve', { body: { participation: p.challenge_part, ok: !p.challenge_name_ok } }); reload(); } catch (e) { setMsg(errText(e)); }
  }

  return (
    <Card title={`المشاركون (${ar(data.participants.length)})`} actions={
      <div className="flex flex-wrap items-center gap-2">
        <input className="field !w-52 !py-2" placeholder="بحث بالاسم أو الفصل" value={q} onChange={(e) => setQ(e.target.value)} aria-label="بحث" />
        <button className="btn-primary btn-sm" disabled={!sel.size || !!busy} onClick={() => issue([...sel])}>{busy === 'cert' ? <Spinner /> : `إصدار شهادات المحددين (${ar(sel.size)})`}</button>
      </div>}>
      {msg && <p role="alert" className="mb-2 text-sm text-red-200">{msg}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="text-silver"><tr className="border-b border-silver/20">
            <th className="w-8 py-2"><input type="checkbox" aria-label="تحديد الكل" checked={!!list.length && list.every((p) => sel.has(p.id))} onChange={(e) => setSel(e.target.checked ? new Set(list.map((p) => p.id)) : new Set())} className="accent-[#b9c5c2]" /></th>
            <th className="text-start">الاسم</th><th className="text-start">الصفة</th><th className="text-start">المرحلة / الفصل</th><th className="text-start">المحتسب</th><th className="text-start">التحدي</th><th className="text-start">عرض الاسم</th><th className="text-start">الشهادة</th><th className="text-start">التسجيل</th><th></th>
          </tr></thead>
          <tbody>{list.map((p: any) => (
            <tr key={p.id} className="border-b border-silver/10">
              <td className="py-2"><input type="checkbox" aria-label={`تحديد ${p.name}`} checked={sel.has(p.id)} onChange={() => toggle(p.id)} className="accent-[#b9c5c2]" /></td>
              <td className="font-medium">{p.name}</td><td>{roleLabel(p.role)}</td><td>{p.stage ? `${p.stage}${p.class_name ? ` · ${ar(p.class_name)}` : ''}` : '—'}</td>
              <td>{ar(p.counted)}</td><td>{p.best_score != null ? `${ar(p.best_score)}/${ar(p.best_total)}` : '—'}</td>
              <td>{p.consent_show ? (p.challenge_part ? <button className="chip" onClick={() => nameOk(p)}>{p.challenge_name_ok ? 'ظاهر على الخريطة' : 'إظهار الاسم'}</button> : 'موافقة') : 'لا'}</td>
              <td>{p.certificate ? <button className="chip" onClick={() => issue([p.id])}>{p.certificate}</button> : <button className="chip" onClick={() => issue([p.id])}>إصدار</button>}</td>
              <td className="text-silver">{fmtDate(p.created_at)}</td>
              <td><button className="text-red-200 hover:underline" onClick={() => del(p)}>حذف</button></td>
            </tr>
          ))}</tbody>
        </table>
        {list.length === 0 && <p className="py-6 text-center text-silver">لا توجد نتائج.</p>}
      </div>
    </Card>
  );
}
