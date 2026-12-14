'use client';
import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export interface LightboxItem {
  id: string;
  title: string;
  subtitle?: string | null;
  caption?: string | null;
  kind: 'image' | 'video' | 'text';
  url?: string | null;
  text?: string | null;
}

function embedOf(url: string): { type: 'iframe' | 'file'; src: string } {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  if (yt) return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0` };
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return { type: 'iframe', src: `https://player.vimeo.com/video/${vm[1]}` };
  return { type: 'file', src: url };
}
export const ytThumb = (url: string) => {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{6,})/);
  return yt ? `https://img.youtube.com/vi/${yt[1]}/hqdefault.jpg` : null;
};

export function Lightbox({ items, index, onIndex, onClose }: { items: LightboxItem[]; index: number | null; onIndex: (i: number) => void; onClose: () => void }) {
  const open = index !== null && items[index];
  useEffect(() => {
    if (index === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      // اتجاه الصفحة من اليمين لليسار: السهم الأيمن = السابق
      if (e.key === 'ArrowLeft') onIndex(Math.min(items.length - 1, index + 1));
      if (e.key === 'ArrowRight') onIndex(Math.max(0, index - 1));
    };
    window.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', k);
      document.body.style.overflow = prev;
    };
  }, [index, items.length, onIndex, onClose]);

  const it = open ? items[index!] : null;
  return (
    <AnimatePresence>
      {it && (
        <motion.div className="fixed inset-0 z-[90] flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-[#031314]/92 backdrop-blur-lg" onClick={onClose} />
          <div className="relative z-10 flex items-center justify-between p-4">
            <div className="min-w-0">
              <p className="truncate text-lg font-bold">{it.title}</p>
              {it.subtitle && <p className="truncate text-sm text-silver">{it.subtitle}</p>}
            </div>
            <button onClick={onClose} aria-label="إغلاق" className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-silver/30 bg-white/5 hover:bg-white/10">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <div className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 pb-4 sm:px-16">
            <motion.div key={it.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }} className="flex max-h-full w-full max-w-6xl items-center justify-center">
              {it.kind === 'image' && it.url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.url} alt={it.title} className="max-h-[78dvh] max-w-full rounded-md object-contain shadow-[0_30px_80px_rgba(0,0,0,.6)]" />
              )}
              {it.kind === 'video' && it.url && (() => {
                const e = embedOf(it.url);
                return e.type === 'iframe' ? (
                  <iframe src={e.src} title={it.title} allow="fullscreen; picture-in-picture" allowFullScreen className="aspect-video w-full max-w-4xl rounded-md bg-black" />
                ) : (
                  <video src={e.src} controls playsInline autoPlay className="max-h-[78dvh] max-w-full rounded-md bg-black" />
                );
              })()}
              {it.kind === 'text' && (
                <div className="paper max-h-[76dvh] w-full max-w-2xl overflow-y-auto rounded-md p-7 scroll-thin sm:p-10">
                  <p className="whitespace-pre-line text-lg leading-9 sm:text-xl">{it.text}</p>
                  <p className="mt-5 border-t border-petrol-shadow/20 pt-3 font-bold text-petrol">{it.subtitle ?? it.title}</p>
                </div>
              )}
            </motion.div>
            {items.length > 1 && (
              <>
                <button aria-label="التالي" onClick={() => onIndex(Math.min(items.length - 1, index! + 1))} disabled={index === items.length - 1} className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-silver/30 bg-black/40 disabled:opacity-20 sm:left-5">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M15 6l-6 6 6 6" /></svg>
                </button>
                <button aria-label="السابق" onClick={() => onIndex(Math.max(0, index! - 1))} disabled={index === 0} className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full border border-silver/30 bg-black/40 disabled:opacity-20 sm:right-5">
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M9 6l6 6-6 6" /></svg>
                </button>
              </>
            )}
          </div>
          {it.caption && <p className="relative z-10 mx-auto max-w-3xl px-5 pb-6 text-center text-silver">{it.caption}</p>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
