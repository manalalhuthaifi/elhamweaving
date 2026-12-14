'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CinematicBg } from '@/components/Bg';
import { Img, LOGO, Modal, OfficialLogos, SoundToggle } from '@/components/ui';
import { RegisterCard } from '@/components/RegisterCard';
import { useParticipant } from '@/lib/client';
import { sfx } from '@/lib/sound';
import { usePlatform } from '@/components/PlatformProvider';

const ease = [0.22, 1, 0.36, 1] as const;

export default function Intro() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { participant, ready } = useParticipant();
  const { settings } = usePlatform();
  const [showReg, setShowReg] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [showBtn, setShowBtn] = useState(false);
  const origin = useRef({ x: 50, y: 80 });

  useEffect(() => {
    router.prefetch('/map');
    const seen = typeof window !== 'undefined' && window.sessionStorage.getItem('ezz.intro.seen') === '1';
    const t = setTimeout(() => setShowBtn(true), reduce ? 0 : seen ? 2200 : 5600);
    return () => clearTimeout(t);
  }, [router, reduce]);

  function go() {
    try {
      window.sessionStorage.setItem('ezz.intro.seen', '1');
    } catch {
      /* تجاهل */
    }
    sfx.whoosh();
    setLeaving(true);
    setTimeout(() => router.push('/map'), reduce ? 50 : 1100);
  }
  function start(e: React.MouseEvent) {
    origin.current = { x: (e.clientX / window.innerWidth) * 100, y: (e.clientY / window.innerHeight) * 100 };
    if (participant) go();
    else setShowReg(true);
  }

  const d = (s: number) => (reduce ? 0 : s);
  return (
    <main className="fixed inset-0 overflow-hidden">
      <CinematicBg variant="hero" />

      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4 sm:p-6">
        <OfficialLogos />
        <div className="flex items-center gap-2">
          <SoundToggle />
        </div>
      </div>

      <div className="absolute inset-0 flex items-start justify-center px-5 pb-24 pt-24 md:items-center md:justify-end md:pl-[6vw] md:pr-[42vw]">
        <div className="flex w-full max-w-xl flex-col items-center text-center">
          <motion.div initial={{ opacity: 0, scale: 0.94, filter: 'blur(14px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} transition={{ duration: d(1.8), delay: d(0.7), ease }}>
            <Img src={LOGO.ezz} alt="يا مال العز" className="h-auto w-[190px] drop-shadow-[0_10px_30px_rgba(0,0,0,.55)] sm:w-[230px]" />
          </motion.div>

          <h1 className="mt-7 space-y-1 text-[2.1rem] font-bold leading-[1.35] sm:text-5xl md:text-6xl">
            {['يا مال العز نرددها', 'وجنودنا تجسدها'].map((line, i) => (
              <span key={line} className="block overflow-hidden pb-1">
                <motion.span className="silver-text block" initial={{ y: '110%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: d(1.1), delay: d(2.5 + i * 0.9), ease }}>
                  {line}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p className="mt-6 max-w-md text-base leading-8 text-silver sm:text-lg" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: d(1.2), delay: d(4.4), ease }}>
            شكرًا لمن يقف على الجبهات حاميًا لهذه البلاد
          </motion.p>

          <div className="mt-9 h-[60px]">
            <AnimatePresence>
              {showBtn && ready && (
                <motion.button
                  onClick={start}
                  className="btn-primary px-9 py-4 text-lg"
                  initial={{ opacity: 0, y: 16, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: d(0.9), ease }}
                  whileTap={{ scale: 0.97 }}
                >
                  <span className="pointer-events-none absolute inset-y-0 start-0 w-1/3 -skew-x-12 bg-white/50 blur-md animate-shine" />
                  <span className="relative">ابدئي رحلة الاعتزاز</span>
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          {participant && showBtn && <p className="mt-3 text-sm text-silver">أهلًا بكِ مجددًا يا {participant.name.split(' ')[0]}</p>}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-10 px-4 pb-4 text-center text-xs text-silver/75 sm:text-sm">
        <p>{settings.school_name} · {settings.program_name}</p>
        <p className="text-silver/55">إعداد النشاط الطلابي: {settings.supervisors}</p>
      </div>

      <Modal open={showReg} onClose={() => setShowReg(false)} label="بطاقة المشاركة">
        <RegisterCard
          onDone={() => {
            setShowReg(false);
            setTimeout(go, 250);
          }}
        />
      </Modal>

      <AnimatePresence>
        {leaving && (
          <motion.div
            className="pointer-events-none fixed inset-0 z-[100]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.9, ease: 'easeInOut' }}
            style={{ background: `radial-gradient(circle at ${origin.current.x}% ${origin.current.y}%, rgba(245,247,244,.95) 0%, rgba(185,197,194,.85) 18%, #173B3D 62%, #0b2c2e 100%)` }}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
