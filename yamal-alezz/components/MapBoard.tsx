'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { KSA_PATH } from '@/lib/ksa-data';
import { buildTiles } from '@/lib/tiles';
import type { TileInfo } from '@/lib/types';
import { fmtDate } from '@/lib/client';

export interface MapProps {
  count: number;
  lit: TileInfo[];
  completed?: boolean;
  pulse?: { idx: number; key: number; fresh: number[] } | null;
  interactive?: boolean;
  className?: string;
  /** يُخفي النافذة المنبثقة (وضع العرض) */
  noPopover?: boolean;
}

/** خريطة العز: فسيفساء ثلاثية الأبعاد داخل حدود المملكة الدقيقة */
export function MapBoard({ count, lit, completed = false, pulse, interactive = true, className = '', noPopover = false }: MapProps) {
  const layout = useMemo(() => buildTiles(Math.max(20, count)), [count]);
  const litMap = useMemo(() => new Map(lit.map((t) => [t.i, t])), [lit]);
  const [sel, setSel] = useState<number | null>(null);
  const [wave, setWave] = useState<{ key: number; origin: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const { tiles, size: s, bounds: b } = layout;

  useEffect(() => {
    if (!pulse) return;
    setWave({ key: pulse.key, origin: pulse.idx });
    const t = setTimeout(() => setWave(null), 3600);
    return () => clearTimeout(t);
  }, [pulse]);

  useEffect(() => {
    if (sel === null) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setSel(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [sel]);

  const originTile = wave ? tiles[wave.origin] : null;
  const face = s * 0.9;
  const gap = (s - face) / 2;
  const depth = Math.max(2, s * 0.13);
  const selTile = sel !== null ? tiles[sel] : null;
  const info = sel !== null ? litMap.get(sel) : undefined;

  // قطع تتلألأ بشكل خفيف (حتمية لتفادي اختلاف العرض بين الخادم والمتصفح)
  const twinkle = (idx: number) => (idx * 7919) % 11 === 0;

  return (
    <div ref={box} className={`relative mx-auto w-full ${className}`}>
      <svg viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`} className={`w-full select-none ${completed ? 'glow-complete' : ''}`} role="img" aria-label="خريطة العز: فسيفساء المملكة العربية السعودية" onClick={() => setSel(null)}>
        <defs>
          <linearGradient id="g-dark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#206164" />
            <stop offset="0.55" stopColor="#0D5055" />
            <stop offset="1" stopColor="#173B3D" />
          </linearGradient>
          <linearGradient id="g-silver" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFFFFF" />
            <stop offset="0.5" stopColor="#E3E9E7" />
            <stop offset="1" stopColor="#B9C5C2" />
          </linearGradient>
          <linearGradient id="g-sweep" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <clipPath id="clip-ksa">
            <path d={KSA_PATH} />
          </clipPath>
          <filter id="f-soft" x="-10%" y="-10%" width="120%" height="130%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>

        {/* ظل أرضي + سُمك الشريحة */}
        <path d={KSA_PATH} transform={`translate(0 ${depth * 3.2})`} fill="#021313" opacity=".55" filter="url(#f-soft)" />
        {[3, 2, 1].map((k) => (
          <path key={k} d={KSA_PATH} transform={`translate(0 ${(depth * k) / 1.2})`} fill={k === 3 ? '#07262a' : k === 2 ? '#0a3135' : '#0d3b40'} />
        ))}

        <g clipPath="url(#clip-ksa)">
          <path d={KSA_PATH} fill="#0b3a3e" />
          {tiles.map((t) => {
            const isLit = litMap.has(t.idx);
            const x = t.x + gap;
            const y = t.y + gap;
            return (
              <g
                key={t.idx}
                className={`tile ${isLit ? 'lit' : ''} ${interactive ? 'hit' : ''} ${sel === t.idx ? 'sel' : ''}`}
                onClick={(e) => {
                  if (!interactive) return;
                  e.stopPropagation();
                  setSel(sel === t.idx ? null : t.idx);
                }}
              >
                <rect x={x} y={y + depth * 0.8} width={face} height={face} rx={s * 0.14} fill="#06222a" opacity=".85" />
                <rect className="face" x={x} y={y} width={face} height={face} rx={s * 0.14} fill="url(#g-dark)" stroke="#2f7f82" strokeOpacity=".35" strokeWidth=".8" />
                <path d={`M${x + s * 0.14} ${y + 1.2}H${x + face - s * 0.14}`} stroke="#9fd0cf" strokeOpacity=".28" strokeWidth="1.2" strokeLinecap="round" />
                <g className={isLit && twinkle(t.idx) ? 'twinkle' : ''} style={isLit && twinkle(t.idx) ? { animationDelay: `${(t.idx % 7) * 0.6}s` } : undefined}>
                  <rect className="lit-face" x={x} y={y} width={face} height={face} rx={s * 0.14} fill="url(#g-silver)" stroke="#fff" strokeOpacity=".7" strokeWidth=".9" />
                  <path className="shine" d={`M${x + s * 0.2} ${y + s * 0.2}L${x + s * 0.55} ${y + s * 0.2}L${x + s * 0.2} ${y + s * 0.55}Z`} fill="#fff" opacity=".55" />
                </g>
              </g>
            );
          })}

          {wave &&
            originTile &&
            tiles.map((t) => {
              const dist = Math.hypot(t.cx - originTile.cx, t.cy - originTile.cy);
              return <rect key={`${wave.key}-${t.idx}`} className="wave-rect" style={{ ['--d' as any]: dist * 1.7 }} x={t.x + gap} y={t.y + gap} width={face} height={face} rx={s * 0.14} />;
            })}

          {completed && (
            <g style={{ mixBlendMode: 'screen' }}>
              <rect className="sweep" x={b.x} y={b.y} width={b.w * 0.28} height={b.h} fill="url(#g-sweep)" opacity=".7" transform={`skewX(-14)`} />
            </g>
          )}
        </g>

        {/* حد المملكة الدقيق */}
        <path d={KSA_PATH} fill="none" stroke="#F5F7F4" strokeOpacity={completed ? 0.95 : 0.55} strokeWidth={completed ? 2.2 : 1.4} strokeLinejoin="round" />

        {wave && originTile && <circle key={`ring-${wave.key}`} className="wave-ring" cx={originTile.cx} cy={originTile.cy} r={b.w * 0.55} />}
      </svg>

      {!noPopover && (
        <AnimatePresence>
          {selTile && (
            <motion.div
              key={sel}
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.2 }}
              className="glass absolute z-20 w-[min(17rem,78vw)] -translate-x-1/2 -translate-y-full p-4 text-start"
              style={{ left: `${Math.min(88, Math.max(12, ((selTile.cx - b.x) / b.w) * 100))}%`, top: `${((selTile.y - b.y) / b.h) * 100}%`, marginTop: -6 }}
              onClick={(e) => e.stopPropagation()}
            >
              {info ? (
                <>
                  <p className="text-xs text-silver">مشاركة معتمدة{info.t ? ` · ${fmtDate(info.t)}` : ''}</p>
                  <p className="mt-1 text-base font-bold">{info.n ?? 'مشاركة وفاء'}</p>
                  {info.m ? <p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-line text-sm leading-7 text-pearl/90 scroll-thin">{info.m}</p> : <p className="mt-1 text-sm text-silver">أضاءت هذه القطعة بعطاء مشاركة من مجتمع المدرسة.</p>}
                </>
              ) : (
                <>
                  <p className="text-base font-bold">قطعة بانتظار مشاركتك</p>
                  <p className="mt-1 text-sm text-silver">أتمّي تحدي الاعتزاز أو أرسلي رسالة وفاء لتُضاء هذه اللوحة.</p>
                  <Link href="/challenge" className="btn-primary btn-sm mt-3">ابدئي التحدي</Link>
                </>
              )}
              <button className="absolute left-2 top-2 text-silver hover:text-pearl" aria-label="إغلاق" onClick={() => setSel(null)}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
