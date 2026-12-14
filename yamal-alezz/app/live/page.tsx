'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MapBoard } from '@/components/MapBoard';
import { CinematicBg } from '@/components/Bg';
import { usePlatform } from '@/components/PlatformProvider';
import { api, toArabicDigits } from '@/lib/client';
import { subscribeTables } from '@/lib/realtime';
import type { WallLetter } from '@/lib/types';
import { Img, LOGO, NotConfigured, Spinner } from '@/components/ui';
import { sfx } from '@/lib/sound';

export default function LivePage() {
  const { state, error, settings, pulse } = usePlatform();
  const [letters, setLetters] = useState<WallLetter[]>([]);
  const [i, setI] = useState(0);
  const [ui, setUi] = useState(true);
  const [full, setFull] = useState(false);
  const hide = useRef<ReturnType<typeof setTimeout>>();

  const loadLetters = useCallback(() => {
    api<{ letters: WallLetter[] }>('/api/letters?limit=40').then((r) => setLetters(r.letters)).catch(() => {});
  }, []);
  useEffect(() => {
    loadLetters();
    const t = setInterval(loadLetters, 30000);
    const off = subscribeTables(['wall_letters'], loadLetters);
    return () => { clearInterval(t); off(); };
  }, [loadLetters]);

  useEffect(() => {
    if (letters.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % letters.length), Math.max(4, settings.live_letter_seconds) * 1000);
    return () => clearInterval(t);
  }, [letters.length, settings.live_letter_seconds]);

  // إبقاء الشاشة مضاءة
  useEffect(() => {
    let lock: any;
    const get = async () => { try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { /* غير مدعوم */ } };
    void get();
    const v = () => document.visibilityState === 'visible' && get();
    document.addEventListener('visibilitychange', v);
    return () => { document.removeEventListener('visibilitychange', v); try { lock?.release(); } catch { /* */ } };
  }, []);

  // إظهار الزر عند حركة المؤشر ثم إخفاؤه تلقائيًا
  useEffect(() => {
    const show = () => {
      setUi(true);
      clearTimeout(hide.current);
      hide.current = setTimeout(() => setUi(false), 3500);
    };
    show();
    window.addEventListener('pointermove', show);
    window.addEventListener('pointerdown', show);
    const fs = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', fs);
    return () => { window.removeEventListener('pointermove', show); window.removeEventListener('pointerdown', show); document.removeEventListener('fullscreenchange', fs); clearTimeout(hide.current); };
  }, []);

  const last = useRef(0);
  useEffect(() => {
    if (pulse && pulse.key !== last.current) { last.current = pulse.key; sfx.chime(); }
  }, [pulse]);

  const toggleFs = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {}));

  if (error === 'not_configured') return <NotConfigured />;
  if (!state) return <div className="grid min-h-dvh place-items-center"><Spinner className="h-9 w-9" /></div>;

  const counted = state.counts.counted;
  const target = Math.max(1, settings.target);
  const pct = Math.min(100, Math.floor((counted / target) * 100));
  const done = counted >= target;
  const L = letters[i % Math.max(1, letters.length)];

  return (
    <main className="fixed inset-0 overflow-hidden text-pearl" style={{ cursor: ui ? 'default' : 'none' }}>
      <CinematicBg variant="site" />
      <div className="relative z-10 grid h-full grid-rows-[auto_1fr_auto] gap-2 p-[2.2vmin] landscape:grid-cols-[1fr_minmax(0,1.5fr)_1fr] landscape:grid-rows-1 landscape:gap-[2vmin]">
        {/* الإحصاءات */}
        <section className="flex items-center justify-around gap-4 landscape:flex-col landscape:justify-center landscape:gap-[4vmin]">
          <img src={LOGO.ezz} alt="يا مال العز" className="hidden h-[18vmin] w-auto landscape:block" />
          <div className="text-center">
            <div className="font-black leading-none silver-text" style={{ fontSize: 'clamp(3rem,12vmin,9rem)' }} aria-live="polite">{toArabicDigits(counted)}</div>
            <div className="mt-1 text-[clamp(1rem,2.6vmin,2rem)] text-silver">مشاركة معتمدة</div>
          </div>
          <div className="text-center">
            <div className="font-black leading-none silver-text" style={{ fontSize: 'clamp(3rem,12vmin,9rem)' }}>{toArabicDigits(pct)}٪</div>
            <div className="mt-1 text-[clamp(1rem,2.6vmin,2rem)] text-silver">اكتمال لوحة العز</div>
          </div>
        </section>

        {/* الخريطة */}
        <section className="grid min-h-0 place-items-center">
          <div className="w-full max-w-[min(100%,80dvh)] landscape:max-w-[min(100%,calc((100dvh-6vmin)*1.16))]">
            <MapBoard count={state.tile_total} lit={state.tiles} completed={done} pulse={pulse} interactive={false} noPopover />
          </div>
        </section>

        {/* الرسائل */}
        <section className="flex min-h-0 items-center justify-center">
          <div className="w-full max-w-xl">
            {done && <p className="mb-3 text-center font-bold silver-text" style={{ fontSize: 'clamp(1.2rem,3.4vmin,2.6rem)' }}>بعطائكم اكتملت لوحة العز</p>}
            <AnimatePresence mode="wait">
              {L ? (
                <motion.figure key={L.id} initial={{ opacity: 0, y: 24, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -18 }} transition={{ duration: 0.8 }} className="paper rounded-md p-[3vmin]">
                  <Img src="/assets/cutouts/envelope.png" className="mb-2 h-[5vmin] w-auto" />
                  <blockquote className="line-clamp-6 whitespace-pre-line leading-[1.9]" style={{ fontSize: 'clamp(1rem,2.5vmin,2rem)' }}>{L.body}</blockquote>
                  <figcaption className="mt-3 border-t border-petrol-shadow/20 pt-2 font-bold text-petrol" style={{ fontSize: 'clamp(.9rem,2vmin,1.5rem)' }}>{L.public_name ?? 'مشاركة وفاء'}</figcaption>
                </motion.figure>
              ) : (
                <motion.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center text-silver" style={{ fontSize: 'clamp(1rem,2.4vmin,1.8rem)' }}>رسائل الوفاء المعتمدة ستظهر هنا</motion.p>
              )}
            </AnimatePresence>
          </div>
        </section>
      </div>

      <button onClick={toggleFs} aria-label={full ? 'الخروج من ملء الشاشة' : 'ملء الشاشة'} className={`fixed bottom-4 left-4 z-20 grid h-12 w-12 place-items-center rounded-full border border-silver/30 bg-black/40 backdrop-blur transition-opacity duration-500 ${ui ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg>
      </button>
    </main>
  );
}
