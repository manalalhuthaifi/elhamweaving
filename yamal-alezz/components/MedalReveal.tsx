'use client';
import { useEffect, useMemo, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { CUT, Img } from './ui';
import { sfx } from '@/lib/sound';

/** وسام العز: فضي ثلاثي الأبعاد يتحرك مع المؤشر/الإمالة، مع حركة احتفالية هادئة */
export function MedalReveal({ celebrate = true, size = 220, play = true }: { celebrate?: boolean; size?: number; play?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 120, damping: 14 });
  const sy = useSpring(my, { stiffness: 120, damping: 14 });
  const rotY = useTransform(sx, [-1, 1], [-24, 24]);
  const rotX = useTransform(sy, [-1, 1], [18, -18]);
  const sheenX = useTransform(sx, [-1, 1], ['-40%', '140%']);

  useEffect(() => {
    if (celebrate && play) sfx.fanfare();
  }, [celebrate, play]);

  const bits = useMemo(
    () => Array.from({ length: 26 }, (_, i) => ({ a: (i / 26) * Math.PI * 2 + (i % 3) * 0.2, r: 150 + ((i * 37) % 120), w: 5 + (i % 4) * 2, h: 9 + (i % 3) * 4, d: (i % 6) * 0.05, rot: (i * 53) % 180 })),
    []
  );

  function move(e: React.PointerEvent) {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    mx.set(((e.clientX - r.left) / r.width) * 2 - 1);
    my.set(((e.clientY - r.top) / r.height) * 2 - 1);
  }

  return (
    <div ref={ref} className="relative mx-auto grid place-items-center" style={{ width: size * 1.8, height: size * 1.7, maxWidth: '100%' }} onPointerMove={move} onPointerLeave={() => { mx.set(0); my.set(0); }}>
      {celebrate && (
        <>
          <motion.div className="absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle, rgba(245,247,244,.5) 0%, rgba(185,197,194,.18) 35%, transparent 65%)' }} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.6, ease: 'easeOut' }} />
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="absolute rounded-full border border-pearl/50" style={{ width: size, height: size }} initial={{ scale: 0.5, opacity: 0.8 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ duration: 2.4, delay: 0.3 + i * 0.5, ease: 'easeOut' }} />
          ))}
          {bits.map((b, i) => (
            <motion.span
              key={i}
              className="absolute rounded-[2px] bg-gradient-to-b from-pearl to-silver"
              style={{ width: b.w, height: b.h }}
              initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.5 }}
              animate={{ x: Math.cos(b.a) * b.r, y: [0, Math.sin(b.a) * b.r - 40, Math.sin(b.a) * b.r + 90], opacity: [0, 1, 0], rotate: b.rot * 4, scale: 1 }}
              transition={{ duration: 2.6, delay: 0.25 + b.d, ease: 'easeOut' }}
            />
          ))}
        </>
      )}
      <motion.div className="relative" style={{ perspective: 900 }} initial={celebrate ? { y: -120, scale: 0.6, opacity: 0 } : false} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: 'spring', damping: 11, stiffness: 90, delay: 0.1 }}>
        <motion.div style={{ rotateY: rotY, rotateX: rotX, transformStyle: 'preserve-3d', width: size }} animate={celebrate ? { rotateZ: [0, -3, 2, 0] } : undefined} transition={{ duration: 2.2, delay: 0.9 }} className="relative">
          <Img src={CUT('medal')} alt="وسام العز" className="relative w-full drop-shadow-[0_24px_30px_rgba(0,0,0,.55)]" />
          <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ WebkitMaskImage: `url(${CUT('medal')})`, maskImage: `url(${CUT('medal')})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%' }}>
            <motion.div className="absolute inset-y-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/70 to-transparent" style={{ left: sheenX }} />
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
