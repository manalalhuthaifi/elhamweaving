'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { api, fmtDate, toArabicDigits } from '@/lib/client';
import { uploadWithTicket } from '@/lib/realtime';
import { compressImage } from '@/lib/image';
import type { Participant, WallDrawing } from '@/lib/types';
import { RequireParticipant } from '@/components/RequireParticipant';
import { Lightbox } from '@/components/Lightbox';
import { CUT, Empty, Img, Spinner } from '@/components/ui';
import { usePlatform } from '@/components/PlatformProvider';
import { sfx } from '@/lib/sound';

export default function BrushPage() {
  const { settings, state } = usePlatform();
  return (
    <div className="space-y-14">
      <header className="mx-auto grid max-w-4xl items-center gap-6 text-center sm:grid-cols-[auto_1fr] sm:text-start">
        <Img src={CUT('palette')} className="mx-auto h-36 w-auto animate-floaty drop-shadow-[0_18px_24px_rgba(0,0,0,.5)] sm:h-44" />
        <div>
          <p className="mb-2 text-sm text-silver">مسابقة الرسم · {settings.campaign_name}</p>
          <h1 className="section-title">ريشة وفاء</h1>
          <p className="mt-3 leading-8 text-silver">مسابقة رسم ضمن حملة «يا مال العز»، تُعبّر فيها المشاركات بريشتهن عن الوفاء والامتنان لجنود الوطن. ارسمي بالألوان أو بالأقلام، ثم ارفعي صورة واضحة للوحتك لتُراجَع وتُعرض في المعرض الإلكتروني بعد اعتمادها.</p>
        </div>
      </header>

      <RequireParticipant>{(p) => (settings.drawings_open ? <Upload p={p} /> : <Empty img="palette" title="استقبال الرسومات متوقف حاليًا" hint="ستُعلن إدارة النشاط عند فتحه من جديد." />)}</RequireParticipant>

      <Gallery count={state?.counts.drawings ?? 0} />
    </div>
  );
}

const ERR: Record<string, string> = {
  title_required: 'اكتبي عنوان اللوحة.',
  bad_type: 'الصيغة غير مدعومة. استخدمي JPG أو PNG أو WEBP.',
  too_large: 'حجم الصورة كبير جدًا.',
  limit_reached: 'وصلتِ إلى الحد الأقصى من اللوحات.',
  closed: 'استقبال الرسومات متوقف حاليًا.',
  bad_image: 'تعذّر قراءة الصورة، جرّبي صورة أخرى.',
  file_missing: 'لم يكتمل رفع الصورة، حاولي مرة أخرى.',
};

function Upload({ p }: { p: Participant }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [show, setShow] = useState(p.consent);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [done, setDone] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!file) return setPreview(null);
    const u = URL.createObjectURL(file);
    setPreview(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  function pick(f?: File | null) {
    setErr('');
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setErr(ERR.bad_type);
    if (f.size > 25 * 1024 * 1024) return setErr('حجم الصورة أكبر من ٢٥ ميجابايت.');
    setFile(f);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (!file) return setErr('اختاري صورة اللوحة أولًا.');
    if (title.trim().length < 2) return setErr(ERR.title_required);
    try {
      setBusy('جارٍ تجهيز الصورة…');
      const c = await compressImage(file);
      setBusy('جارٍ الرفع…');
      const init = await api<{ id: string; ticket: any }>('/api/drawings/init', { body: { id: p.id, token: p.token, title, description: desc, show, mime: c.mime, size: c.blob.size } });
      await uploadWithTicket(init.ticket, c.blob, c.mime);
      setBusy('جارٍ الإرسال…');
      await api('/api/drawings/complete', { body: { id: p.id, token: p.token, drawing: init.id } });
      sfx.chime();
      setDone(true);
    } catch (ex: any) {
      setErr(ERR[ex?.message] ?? 'تعذّر رفع اللوحة، حاولي مرة أخرى.');
    } finally {
      setBusy('');
    }
  }

  function reset() {
    setFile(null);
    setTitle('');
    setDesc('');
    setDone(false);
    setErr('');
  }

  return (
    <section className="glass mx-auto max-w-4xl p-5 sm:p-8">
      <AnimatePresence mode="wait">
        {done ? (
          <motion.div key="ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="py-6 text-center">
            <Img src={CUT('palette')} className="mx-auto mb-3 h-20 w-auto" />
            <h2 className="text-2xl font-bold">وصلت لوحتك، شكرًا لريشتك</h2>
            <p className="mx-auto mt-2 max-w-md text-silver">ستُراجعها إدارة المدرسة، وبعد اعتمادها تظهر في معرض «ريشة وفاء» وتُضيء قطعة في خريطة العز.</p>
            <button className="btn-primary mt-6" onClick={reset}>رفع لوحة أخرى</button>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={submit} noValidate className="grid gap-6 md:grid-cols-2">
            <div>
              <label
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}
                className={`relative flex aspect-[4/3] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed text-center transition ${drag ? 'border-pearl bg-pearl/10' : 'border-silver/35 bg-petrol-shadow/40 hover:border-pearl/60'}`}
              >
                <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="معاينة اللوحة" className="h-full w-full object-contain" />
                ) : (
                  <div className="p-6">
                    <svg viewBox="0 0 24 24" className="mx-auto mb-3 h-10 w-10 text-silver" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V5m0 0l-4 4m4-4l4 4M5 19h14" /></svg>
                    <p className="font-semibold">اسحبي صورة اللوحة هنا أو اضغطي للاختيار</p>
                    <p className="mt-1 text-sm text-silver">JPG أو PNG أو WEBP</p>
                  </div>
                )}
              </label>
              {file && <button type="button" onClick={() => { setFile(null); if (input.current) input.current.value = ''; }} className="mt-2 text-sm text-silver underline-offset-4 hover:underline">تغيير الصورة</button>}
            </div>

            <div className="space-y-4">
              <div className="rounded-xl bg-white/[.04] p-3 text-sm text-silver">المشاركة: <span className="font-semibold text-pearl">{p.name}</span>{p.class_name ? ` · الفصل ${toArabicDigits(p.class_name)}` : ''}</div>
              <div>
                <label className="label" htmlFor="d-title">عنوان اللوحة</label>
                <input id="d-title" className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} placeholder="مثال: عهد الوفاء" />
              </div>
              <div>
                <label className="label" htmlFor="d-desc">وصف مختصر (اختياري)</label>
                <textarea id="d-desc" className="field resize-none" rows={3} value={desc} onChange={(e) => setDesc(e.target.value.slice(0, 300))} placeholder="ما الفكرة التي أردتِ التعبير عنها؟" />
              </div>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-silver/20 bg-white/[.03] p-3 text-sm text-silver">
                <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="mt-1 h-4 w-4 accent-[#b9c5c2]" />
                <span>أوافق على عرض اسمي وفصلي مع لوحتي في المعرض بعد الاعتماد.</span>
              </label>
              {err && <p role="alert" className="rounded-lg border border-red-300/30 bg-red-900/20 px-3 py-2 text-sm text-red-100">{err}</p>}
              <button className="btn-primary w-full" disabled={!!busy}>{busy ? <><Spinner /> {busy}</> : 'إرسال اللوحة'}</button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </section>
  );
}

function Gallery({ count }: { count: number }) {
  const [list, setList] = useState<WallDrawing[] | null>(null);
  const [idx, setIdx] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    api<{ drawings: WallDrawing[] }>('/api/drawings').then((r) => live && setList(r.drawings)).catch(() => live && setList([]));
    return () => { live = false; };
  }, [count]);

  return (
    <section>
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold silver-text sm:text-3xl">معرض ريشة وفاء</h2>
        <p className="mt-1 text-sm text-silver">لوحات معتمدة بريشات مجتمع المدرسة. اضغطي على أي لوحة لتكبيرها.</p>
      </div>
      {list === null ? (
        <div className="grid h-40 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : list.length === 0 ? (
        <Empty img="palette" title="المعرض ينتظر أولى اللوحات" hint="ستظهر هنا اللوحات بعد مراجعتها واعتمادها." />
      ) : (
        <div className="relative overflow-hidden rounded-3xl border border-silver/15 bg-gradient-to-b from-[#0a2a2d] via-[#0c3236] to-[#082326] px-4 py-10 sm:px-10">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(245,247,244,.10),transparent_60%)]" />
          <div className="relative grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((d, i) => (
              <motion.figure key={d.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.6, delay: (i % 3) * 0.08 }} className="group relative">
                <div className="pointer-events-none absolute -top-8 left-1/2 h-24 w-[70%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_50%_0%,rgba(245,247,244,.28),transparent_70%)] opacity-70 transition group-hover:opacity-100" />
                <button onClick={() => setIdx(i)} className="relative block w-full rounded-[6px] p-[10px] shadow-[0_24px_40px_-14px_rgba(0,0,0,.7)] transition duration-500 group-hover:-translate-y-1" style={{ background: 'linear-gradient(145deg,#f3f6f5,#9eb0ac 38%,#e4eae8 58%,#7d8f8b)' }} aria-label={`عرض لوحة ${d.title}`}>
                  <span className="block bg-[#f5f7f4] p-[12px] shadow-[inset_0_2px_8px_rgba(0,0,0,.25)]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.url} alt={d.title} loading="lazy" className="aspect-[4/3] w-full bg-white object-cover" />
                  </span>
                </button>
                <figcaption className="mx-auto mt-4 w-[88%] rounded-md border border-silver/25 bg-white/[.05] px-3 py-2 text-center">
                  <p className="truncate font-bold">{d.title}</p>
                  <p className="truncate text-xs text-silver">{d.public_name ? `${d.public_name}${d.class_label ? ` · ${toArabicDigits(d.class_label)}` : ''}` : 'مشاركة وفاء'}</p>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        </div>
      )}
      <Lightbox
        items={(list ?? []).map((d) => ({ id: d.id, title: d.title, subtitle: d.public_name ? `${d.public_name}${d.class_label ? ` · الفصل ${toArabicDigits(d.class_label)}` : ''}` : null, caption: d.description, kind: 'image' as const, url: d.url }))}
        index={idx}
        onIndex={setIdx}
        onClose={() => setIdx(null)}
      />
      <span className="hidden">{fmtDate()}</span>
    </section>
  );
}
