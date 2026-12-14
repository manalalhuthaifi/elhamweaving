'use client';
import { useState } from 'react';
import { adm, admDownload, errText } from '@/lib/admin-client';
import { toArabicDigits as ar } from '@/lib/client';
import { Spinner } from '@/components/ui';
import { Card, Loading, Stat, useLoad, roleLabel } from './common';

export function Overview() {
  const { data, err } = useLoad(() => adm<any>('overview'));
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  if (!data) return <Loading err={err} />;
  const { overview: ov, state } = data;
  const target = Math.max(1, state.settings.target);
  const pct = Math.min(100, Math.floor((ov.counted / target) * 100));

  async function dl(fmt: 'xlsx' | 'csv') {
    setBusy(fmt); setMsg('');
    try { await admDownload('export', { format: fmt }, fmt === 'csv' ? 'participants.csv' : 'yamal-alezz.xlsx'); } catch (e) { setMsg(errText(e)); } finally { setBusy(''); }
  }
  async function report() {
    setBusy('pdf'); setMsg('');
    try {
      const d = await adm<any>('report-data');
      const { buildReportPdf } = await import('@/lib/report');
      const s = state.settings;
      await buildReportPdf(d, { school: s.school_name, campaign: s.campaign_name, program: s.program_name, supervisors: s.supervisors });
    } catch (e) { setMsg(errText(e)); } finally { setBusy(''); }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="إجمالي المسجلات" value={ar(ov.participants)} />
        <Stat label="مشاركات معتمدة محتسبة" value={ar(ov.counted)} />
        <Stat label="اكتمال الخريطة" value={`${ar(pct)}٪`} />
        <Stat label="شهادات صادرة" value={ar(ov.certificates)} />
        <Stat label="رسائل قيد المراجعة" value={ar(ov.letters.pending ?? 0)} />
        <Stat label="رسومات قيد المراجعة" value={ar(ov.drawings.pending ?? 0)} />
        <Stat label="محاولات التحدي" value={ar(ov.challenge.attempts)} />
        <Stat label="متوسط نتيجة التحدي" value={ov.challenge.avg_pct == null ? '—' : `${ar(ov.challenge.avg_pct)}٪`} />
      </div>
      <Card title="تقدّم الخريطة">
        <div className="h-4 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-l from-pearl to-silver transition-all" style={{ width: `${pct}%` }} /></div>
        <p className="mt-2 text-sm text-silver">{ar(ov.counted)} من {ar(target)} · عدد القطع {ar(state.tile_total)} · المضاءة {ar(state.tiles.length)}</p>
      </Card>
      <Card title="التقارير والتصدير" actions={msg ? <span role="alert" className="text-sm text-red-200">{msg}</span> : null}>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary btn-sm" onClick={() => dl('xlsx')} disabled={!!busy}>{busy === 'xlsx' ? <Spinner /> : 'تصدير Excel'}</button>
          <button className="btn-ghost btn-sm" onClick={() => dl('csv')} disabled={!!busy}>{busy === 'csv' ? <Spinner /> : 'تصدير CSV'}</button>
          <button className="btn-ghost btn-sm" onClick={report} disabled={!!busy}>{busy === 'pdf' ? <Spinner /> : 'تقرير التوثيق PDF'}</button>
        </div>
      </Card>
      <Card title="المشاركة حسب الصفة والمرحلة والفصل">
        {ov.by_group.length === 0 ? <p className="text-silver">لا توجد تسجيلات بعد.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-sm">
            <thead className="text-silver"><tr className="border-b border-silver/20 text-start"><th className="py-2 text-start">المجموعة</th><th className="text-start">المسجلات</th><th className="text-start">المحتسبة</th></tr></thead>
            <tbody>{ov.by_group.map((g: any, i: number) => (
              <tr key={i} className="border-b border-silver/10"><td className="py-2">{g.role === 'student' ? `${g.stage ?? '—'}${g.class ? ` · الفصل ${ar(g.class)}` : ''}` : roleLabel(g.role)}</td><td>{ar(g.participants)}</td><td>{ar(g.counted)}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
      <Card title="نتائج تحدي الاعتزاز حسب السؤال">
        {ov.challenge.by_question.length === 0 ? <p className="text-silver">لا توجد محاولات بعد.</p> : (
          <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-sm">
            <thead className="text-silver"><tr className="border-b border-silver/20"><th className="py-2 text-start">السؤال</th><th className="text-start">المحاولات</th><th className="text-start">الصحيحة من أول مرة</th></tr></thead>
            <tbody>{ov.challenge.by_question.map((q: any, i: number) => (
              <tr key={i} className="border-b border-silver/10"><td className="max-w-[28rem] py-2">{q.prompt}</td><td>{ar(q.attempts)}</td><td>{ar(Math.round((q.correct / q.attempts) * 100))}٪</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </Card>
    </div>
  );
}
