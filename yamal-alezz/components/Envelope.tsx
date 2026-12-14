'use client';
import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { CUT } from './ui';

/* إحداثيات القصاصة الأصلية (285×205 بكسل) */
const W = 285;
const H = 205;
const TL = { x: 2, y: 34 };
const TR = { x: 247, y: 2 };
const ANG = (Math.atan2(TR.y - TL.y, TR.x - TL.x) * 180) / Math.PI; // ≈ -7.7°
const FLAP: [number, number][] = [[2, 34], [247, 2], [196, 96], [190, 138], [150, 146], [110, 138], [106, 100]];
const pct = ([x, y]: [number, number]) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`;
const flapPoly = `polygon(${FLAP.map(pct).join(',')})`;
const bodyPoly = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${FLAP.map(pct).join(',')}, ${pct(FLAP[0])}, 0 0)`;
const ORIGIN = `${((TL.x / W) * 100).toFixed(2)}% ${((TL.y / H) * 100).toFixed(2)}%`;

/**
 * الظرف البريدي (القصاصة المرفقة): يُفتح غطاؤه بحركة قلب حول حافته العليا،
 * وتوجد فتحة خلفية للورقة تظهر عند الفتح.
 */
export const Envelope = forwardRef<HTMLDivElement, { open: boolean; paper: 'hidden' | 'peek' | 'in'; className?: string; glow?: boolean }>(function Envelope({ open, paper, className = '', glow = false }, ref) {
  const paperY = paper === 'hidden' ? '40%' : paper === 'peek' ? '-34%' : '15%';
  return (
    <div ref={ref} className={`relative w-full ${className}`} style={{ aspectRatio: `${W} / ${H}` }}>
      {/* داخل الظرف */}
      <motion.div className="absolute inset-0" style={{ clipPath: flapPoly, background: 'linear-gradient(180deg,#6d807c,#a3b3af)' }} animate={{ opacity: open ? 1 : 0 }} transition={{ duration: 0.4 }} />

      {/* ورقة الرسالة داخل الظرف */}
      <motion.div
        className="absolute left-[16%] right-[16%] bottom-[14%] top-[2%] rounded-[3px] paper"
        initial={false}
        animate={{ y: paperY, opacity: paper === 'hidden' ? 0 : 1 }}
        transition={{ type: 'spring', damping: 20, stiffness: 120 }}
        style={{ boxShadow: '0 -4px 14px rgba(0,0,0,.25)' }}
      >
        <div className="mx-auto mt-[9%] h-[5%] w-[55%] rounded bg-petrol-shadow/25" />
        <div className="mx-auto mt-[6%] h-[4%] w-[72%] rounded bg-petrol-shadow/15" />
      </motion.div>

      {/* جسم الظرف (بدون الغطاء) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={CUT('envelope-clean')} alt="" draggable={false} className="absolute inset-0 h-full w-full" style={{ clipPath: bodyPoly }} />

      {/* الغطاء: تدوير → قلب حول الحافة → إلغاء التدوير */}
      <motion.div className="absolute inset-0" style={{ transformOrigin: ORIGIN, rotate: `${ANG}deg`, zIndex: open ? 0 : 3 }}>
        <motion.div className="absolute inset-0" style={{ transformOrigin: ORIGIN }} initial={false} animate={{ scaleY: open ? -0.94 : 1, filter: open ? 'brightness(.86)' : 'brightness(1)' }} transition={{ duration: 0.75, ease: [0.5, 0, 0.2, 1] }}>
          <div className="absolute inset-0" style={{ transformOrigin: ORIGIN, transform: `rotate(${-ANG}deg)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={CUT('envelope-clean')} alt="" draggable={false} className="h-full w-full" style={{ clipPath: flapPoly }} />
          </div>
        </motion.div>
      </motion.div>

      {glow && <motion.div className="pointer-events-none absolute inset-0 rounded-full" style={{ background: 'radial-gradient(circle at 52% 52%, rgba(245,247,244,.7), transparent 40%)' }} initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0] }} transition={{ duration: 1.1 }} />}
    </div>
  );
});
