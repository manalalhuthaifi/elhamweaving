'use client';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect } from 'react';
import { setSound, useSoundEnabled, sfx } from '@/lib/sound';

/* صور مباشرة (ملفات مُحسَّنة مسبقًا) */
export function Img({ src, alt = '', className = '', ...r }: { src: string; alt?: string; className?: string } & React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} draggable={false} decoding="async" {...r} />;
}

export const CUT = (n: string) => `/assets/cutouts/${n}.png`;
export const LOGO = { ezz: '/assets/logos/ya-mal-al-ezz.png', etizaz: '/assets/logos/etizaz.png', moe: '/assets/logos/moe.png' };

export function OfficialLogos({ className = '', size = 'md' }: { className?: string; size?: 'sm' | 'md' }) {
  const h = size === 'sm' ? 'h-7' : 'h-10';
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <Img src={LOGO.moe} alt="وزارة التعليم" className={`${h} w-auto opacity-90`} />
      <span className="h-6 w-px bg-silver/30" />
      <Img src={LOGO.etizaz} alt="برنامج اعتزاز" className={`${size === 'sm' ? 'h-5' : 'h-7'} w-auto opacity-90`} />
    </div>
  );
}

export function SoundToggle(_p: { className?: string }) {
  return null;
}
export function _SoundToggleOld({ className = '' }: { className?: string }) {
  const on = useSoundEnabled();
  return (
    <button
      type="button"
      onClick={() => {
        setSound(!on);
        if (!on) setTimeout(() => sfx.chime(), 60);
      }}
      aria-pressed={on}
      aria-label={on ? 'إيقاف المؤثرات الصوتية' : 'تشغيل المؤثرات الصوتية'}
      title={on ? 'إيقاف المؤثرات الصوتية' : 'تشغيل المؤثرات الصوتية'}
      className={`grid h-10 w-10 place-items-center rounded-full border border-silver/30 bg-white/[.05] text-pearl transition hover:bg-white/10 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" />
        {on ? (
          <>
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
            <path d="M18 6.5a8 8 0 0 1 0 11" />
          </>
        ) : (
          <path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5" />
        )}
      </svg>
    </button>
  );
}

export function Modal({ open, onClose, children, label, wide = false }: { open: boolean; onClose: () => void; children: React.ReactNode; label: string; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <div className="absolute inset-0 bg-[#041718]/80 backdrop-blur-md" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className={`glass relative max-h-[92dvh] w-full overflow-y-auto scroll-thin rounded-b-none p-5 sm:rounded-b-[1.25rem] sm:p-8 ${wide ? 'max-w-4xl' : 'max-w-lg'}`}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 260 }}
          >
            <button onClick={onClose} aria-label="إغلاق" className="absolute left-3 top-3 grid h-9 w-9 place-items-center rounded-full border border-silver/25 text-silver transition hover:bg-white/10 hover:text-pearl">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`inline-block h-5 w-5 animate-spin rounded-full border-2 border-silver/30 border-t-pearl ${className}`} />;
}

export function NotConfigured() {
  return (
    <div className="glass mx-auto max-w-xl p-8 text-center">
      <Img src={CUT('shield')} className="mx-auto mb-4 h-20 w-auto" />
      <h2 className="mb-2 text-xl font-bold">المنصة غير مهيّأة بعد</h2>
      <p className="text-silver">لم تُضبط متغيرات الاتصال بقاعدة بيانات Supabase بعد. راجعي ملف README لخطوات التهيئة.</p>
    </div>
  );
}

export function Empty({ img, title, hint }: { img: string; title: string; hint?: string }) {
  return (
    <div className="glass mx-auto flex max-w-md flex-col items-center gap-3 p-8 text-center">
      <Img src={CUT(img)} className="h-20 w-auto opacity-80" />
      <p className="text-lg font-semibold">{title}</p>
      {hint && <p className="text-sm text-silver">{hint}</p>}
    </div>
  );
}

export { Image };
