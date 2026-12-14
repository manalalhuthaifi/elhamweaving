'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapBoard } from '@/components/MapBoard';
import { usePlatform } from '@/components/PlatformProvider';
import { CUT, Img, NotConfigured, Spinner } from '@/components/ui';
import { toArabicDigits, useParticipant } from '@/lib/client';
import { useEffect, useRef, useState } from 'react';
import { sfx } from '@/lib/sound';

export default function MapPage() {
  const { state, error, settings, pulse } = usePlatform();
  const { participant } = useParticipant();
  const lastPulse = useRef(0);
  const [celebrated, setCelebrated] = useState(false);

  useEffect(() => {
    if (pulse && pulse.key !== lastPulse.current) {
      lastPulse.current = pulse.key;
      sfx.chime();
    }
  }, [pulse]);

  if (error === 'not_configured') return <NotConfigured />;
  if (!state) return <div className="grid min-h-[50vh] place-items-center"><Spinner className="h-8 w-8" /></div>;

  const counted = state.counts.counted;
  const target = Math.max(1, settings.target);
  const pct = Math.min(100, Math.floor((counted / target) * 100));
  const completed = counted >= target;
  void celebrated; void setCelebrated;

  return (
    <div className="space-y-8">
      <motion.header initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <p className="mb-2 text-sm text-silver">{settings.campaign_name}</p>
        <h1 className="section-title">خريطة العز</h1>
        <p className="mx-auto mt-3 max-w-2xl text-silver">كل قطعة تُضاء بمشاركة معتمدة من مجتمع المدرسة وفاءً لجنود الوطن، حتى تكتمل لوحة العز على أرض المملكة.</p>
      </motion.header>

      <div className="grid items-center gap-8 lg:grid-cols-[1fr_20rem]">
        <section className="glass relative overflow-hidden p-3 sm:p-6" aria-label="الخريطة التفاعلية">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(185,197,194,.12),transparent_65%)]" />
          <MapBoard count={state.tile_total || settings.tile_count} lit={state.tiles} pulse={pulse} completed={completed} className="max-w-3xl" />
          {completed && (
            <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="silver-text mt-2 text-center text-2xl font-bold sm:text-3xl">
              بعطائكم اكتملت لوحة العز
            </motion.p>
          )}
          <p className="mt-3 text-center text-xs text-silver/70">اضغطي على أي قطعة لمعرفة صاحبتها</p>
        </section>

        <aside className="space-y-4">
          <div className="glass p-6">
            <p className="text-sm text-silver">نسبة اكتمال الخريطة</p>
            <p className="silver-text mt-1 text-6xl font-bold tabular-nums" aria-live="polite">{toArabicDigits(pct)}٪</p>
            <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-petrol-shadow/80" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <motion.div className="h-full rounded-full bg-gradient-to-l from-silver to-pearl" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1.2, ease: 'easeOut' }} />
            </div>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-white/[.05] p-3">
                <dt className="text-xs text-silver">المشاركات المعتمدة</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">{toArabicDigits(counted)}</dd>
              </div>
              <div className="rounded-xl bg-white/[.05] p-3">
                <dt className="text-xs text-silver">الهدف</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">{toArabicDigits(target)}</dd>
              </div>
            </dl>
          </div>

          <div className="glass flex items-center gap-4 p-5">
            <Img src={CUT('helmet')} className="h-16 w-auto" />
            <div>
              <p className="font-semibold">{participant ? `أهلًا يا ${participant.name.split(' ')[0]}` : 'كوني القطعة التالية'}</p>
              <p className="text-sm text-silver">أتمّي التحدي لتضيء قطعتك على الخريطة.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/challenge" className="btn-primary">تحدي الاعتزاز</Link>
            <Link href="/hearts" className="btn-ghost">رسالة وفاء</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
