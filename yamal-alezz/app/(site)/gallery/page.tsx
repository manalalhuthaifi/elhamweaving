'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { api, toArabicDigits } from '@/lib/client';
import type { GalleryItem, WallDrawing, WallLetter } from '@/lib/types';
import { Lightbox, ytThumb, type LightboxItem } from '@/components/Lightbox';
import { CUT, Empty, Img, NotConfigured, Spinner } from '@/components/ui';

type Entry = LightboxItem & { type: 'image' | 'video' | 'letter' | 'drawing' | 'initiative'; thumb?: string | null };
const TABS: { id: string; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'image', label: 'الصور' },
  { id: 'video', label: 'الفيديو' },
  { id: 'letter', label: 'رسائل الوفاء' },
  { id: 'drawing', label: 'الرسومات' },
  { id: 'initiative', label: 'شواهد المبادرات' },
];

export default function GalleryPage() {
  const [data, setData] = useState<{ items: GalleryItem[]; letters: WallLetter[]; drawings: WallDrawing[] } | null>(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('all');
  const [idx, setIdx] = useState<number | null>(null);

  useEffect(() => {
    api<any>('/api/gallery').then(setData).catch((e) => setErr(e.message));
  }, []);

  const entries: Entry[] = useMemo(() => {
    if (!data) return [];
    const a: Entry[] = [];
    for (const i of data.items) {
      if (i.kind === 'image') a.push({ id: i.id, type: 'image', kind: 'image', title: i.title, caption: i.caption, url: i.url, thumb: i.url });
      else if (i.kind === 'video') a.push({ id: i.id, type: 'video', kind: 'video', title: i.title, caption: i.caption, url: i.url, thumb: i.url ? ytThumb(i.url) : null });
      else a.push(i.url ? { id: i.id, type: 'initiative', kind: 'image', title: i.title, caption: i.caption, url: i.url, thumb: i.url } : { id: i.id, type: 'initiative', kind: 'text', title: i.title, text: i.caption ?? i.title, subtitle: i.title });
    }
    for (const l of data.letters) a.push({ id: 'l' + l.id, type: 'letter', kind: 'text', title: 'رسالة وفاء', subtitle: l.public_name ?? 'مشاركة وفاء', text: l.body });
    for (const d of data.drawings) a.push({ id: 'd' + d.id, type: 'drawing', kind: 'image', title: d.title, subtitle: d.public_name ? `${d.public_name}${d.class_label ? ` · الفصل ${toArabicDigits(d.class_label)}` : ''}` : null, caption: d.description, url: d.url, thumb: d.url });
    return a;
  }, [data]);

  const shown = tab === 'all' ? entries : entries.filter((e) => e.type === tab);

  if (err === 'not_configured') return <NotConfigured />;
  return (
    <div className="space-y-8">
      <header className="text-center">
        <Img src={CUT('skyline')} className="mx-auto mb-4 h-16 w-auto opacity-90" />
        <h1 className="section-title">معرض الاعتزاز</h1>
        <p className="mx-auto mt-3 max-w-2xl text-silver">توثيق لفعاليات المدرسة ومشاركاتها في حملة «يا مال العز»: صور ومقاطع ورسائل وفاء ورسومات وشواهد المبادرات.</p>
      </header>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:justify-center" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`shrink-0 rounded-full border px-5 py-2 text-sm font-medium transition ${tab === t.id ? 'border-pearl/80 bg-pearl/15 text-pearl shadow-silver' : 'border-silver/25 text-silver hover:bg-white/[.07]'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="grid h-40 place-items-center"><Spinner className="h-8 w-8" /></div>
      ) : shown.length === 0 ? (
        <Empty img="skyline" title="لا توجد محتويات في هذا القسم بعد" hint="تُضاف المحتويات من إدارة النشاط." />
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {shown.map((e, i) => (
            <motion.button
              key={e.id}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.5, delay: (i % 6) * 0.05 }}
              onClick={() => setIdx(i)}
              className="group relative mb-4 block w-full break-inside-avoid overflow-hidden rounded-2xl border border-silver/15 bg-petrol-shadow/60 text-start shadow-glass"
            >
              {e.thumb ? (
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={e.thumb} alt={e.title} loading="lazy" className="w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
                  {e.type === 'video' && <PlayBadge />}
                </div>
              ) : e.type === 'video' && e.url ? (
                <div className="relative">
                  <video src={`${e.url}#t=0.6`} preload="metadata" muted playsInline className="w-full bg-black object-cover" />
                  <PlayBadge />
                </div>
              ) : (
                <div className="paper m-3 rounded-md p-5">
                  <Img src={CUT(e.type === 'letter' ? 'envelope' : 'shield')} className="mb-2 h-8 w-auto" />
                  <p className="line-clamp-6 whitespace-pre-line leading-8">{e.text}</p>
                </div>
              )}
              <div className="p-4">
                <span className="chip mb-2">{TABS.find((t) => t.id === e.type)?.label ?? ''}</span>
                <p className="font-bold">{e.title}</p>
                {(e.subtitle || e.caption) && <p className="mt-1 line-clamp-2 text-sm text-silver">{e.subtitle ?? e.caption}</p>}
              </div>
            </motion.button>
          ))}
        </div>
      )}
      <Lightbox items={shown} index={idx} onIndex={setIdx} onClose={() => setIdx(null)} />
    </div>
  );
}

function PlayBadge() {
  return (
    <span className="absolute inset-0 grid place-items-center bg-black/25 transition group-hover:bg-black/10">
      <span className="grid h-16 w-16 place-items-center rounded-full border border-pearl/60 bg-petrol-shadow/70 backdrop-blur">
        <svg viewBox="0 0 24 24" className="h-7 w-7 -translate-x-0.5" fill="#f5f7f4"><path d="M8 5.5v13l11-6.5z" /></svg>
      </span>
    </span>
  );
}
