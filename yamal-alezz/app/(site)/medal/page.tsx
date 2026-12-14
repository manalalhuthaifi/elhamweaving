'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { api, fmtDate } from '@/lib/client';
import type { Participant } from '@/lib/types';
import { RequireParticipant } from '@/components/RequireParticipant';
import { MedalReveal } from '@/components/MedalReveal';
import { Img, CUT, Spinner } from '@/components/ui';
import { usePlatform } from '@/components/PlatformProvider';
import { certificatesToPdf } from '@/lib/certificate';
import { toArabicDigits } from '@/lib/client';

export default function MedalPage() {
  return <RequireParticipant>{(p) => <Medal p={p} />}</RequireParticipant>;
}

const KIND: Record<string, string> = { challenge: 'تحدي الاعتزاز', letter: 'رسالة وفاء', drawing: 'لوحة ريشة وفاء' };
const ST: Record<string, string> = { approved: 'معتمدة', pending: 'قيد المراجعة', rejected: 'غير معتمدة' };

function Medal({ p }: { p: Participant }) {
  const { settings } = usePlatform();
  const [me, setMe] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [replay, setReplay] = useState(0);

  useEffect(() => {
    api('/api/me', { body: { id: p.id, token: p.token } }).then(setMe).catch(() => setErr('load'));
  }, [p.id, p.token]);

  async function cert() {
    setBusy(true);
    setErr('');
    try {
      const c = await api<any>('/api/certificate', { body: { id: p.id, token: p.token } });
      await certificatesToPdf(
        [{ name: c.name, role: c.role, stage: c.stage, class_name: c.class_name, serial: c.serial, date: c.date, school: settings.school_name, campaign: settings.campaign_name, program: settings.program_name, supervisors: settings.supervisors }],
        `certificate-${c.serial}.pdf`
      );
    } catch (e: any) {
      setErr(e?.message === 'self_disabled' ? 'إصدار الشهادات من إدارة المدرسة حاليًا.' : 'تعذّر إصدار الشهادة.');
    } finally {
      setBusy(false);
    }
  }

  if (!me) return <div className="grid min-h-[40vh] place-items-center">{err ? <p className="text-silver">تعذّر تحميل البيانات.</p> : <Spinner className="h-8 w-8" />}</div>;
  const eligible: boolean = me.eligible;

  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="text-sm text-silver">{settings.campaign_name}</p>
      <h1 className="section-title mt-1">وسام العز</h1>

      <div className={`relative mt-4 ${eligible ? '' : 'opacity-40 grayscale'}`}>
        <MedalReveal key={replay} celebrate={eligible} play={eligible && replay > 0} />
        {eligible && <button onClick={() => setReplay((r) => r + 1)} className="mx-auto mt-1 text-sm text-silver underline-offset-4 hover:text-pearl hover:underline">إعادة الاحتفال</button>}
      </div>

      {eligible ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <h2 className="mt-4 text-2xl font-bold">هنيئًا لكِ يا {p.name.split(' ')[0]}</h2>
          <p className="mx-auto mt-2 max-w-lg text-silver">اعتُمدت مشاركتك في الحملة، وأُضيئت قطعة باسمك في لوحة العز.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button onClick={cert} disabled={busy} className="btn-primary">{busy ? <Spinner /> : 'تنزيل شهادة المشاركة (PDF)'}</button>
            <Link href="/map" className="btn-ghost">خريطة العز</Link>
          </div>
          {err && <p role="alert" className="mt-3 text-sm text-red-200">{err}</p>}
        </motion.div>
      ) : (
        <div className="mt-4">
          <h2 className="text-xl font-bold">الوسام بانتظار اعتماد مشاركتك</h2>
          <p className="mx-auto mt-2 max-w-lg text-silver">أتمّي تحدي الاعتزاز، أو أرسلي رسالة وفاء أو لوحة، وبعد اعتماد المشاركة يظهر وسامك وتتاح شهادتك.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/challenge" className="btn-primary">تحدي الاعتزاز</Link>
            <Link href="/hearts" className="btn-ghost">رسالة وفاء</Link>
            <Link href="/brush" className="btn-ghost">ريشة وفاء</Link>
          </div>
        </div>
      )}

      <section className="glass mt-10 p-6 text-start">
        <div className="mb-3 flex items-center gap-3"><Img src={CUT('shield')} className="h-9 w-auto" /><h3 className="text-lg font-bold">مشاركاتك</h3></div>
        {me.participations.length === 0 ? (
          <p className="text-silver">لا توجد مشاركات مسجلة بعد.</p>
        ) : (
          <ul className="divide-y divide-silver/15">
            {me.participations.map((x: any, i: number) => (
              <li key={i} className="flex items-center justify-between gap-3 py-3">
                <span>{KIND[x.kind] ?? x.kind}<span className="ms-2 text-xs text-silver">{fmtDate(x.at)}</span></span>
                <span className={`chip ${x.status === 'approved' ? 'border-pearl/60 text-pearl' : ''}`}>{ST[x.status]}{x.status === 'approved' && !x.counted ? ' · غير محتسبة (تكرار)' : ''}</span>
              </li>
            ))}
          </ul>
        )}
        {me.best_score != null && <p className="mt-3 text-sm text-silver">أفضل نتيجة في التحدي: {toArabicDigits(me.best_score)} من {toArabicDigits(me.best_total)}</p>}
      </section>
    </div>
  );
}
