'use client';
import { useEffect, useRef, useState } from 'react';
import { animate, AnimatePresence, motion } from 'framer-motion';
import { api } from '@/lib/client';
import { sfx } from '@/lib/sound';
import type { Participant, WallLetter } from '@/lib/types';
import { RequireParticipant } from '@/components/RequireParticipant';
import { Envelope } from '@/components/Envelope';
import { Modal, Spinner, Empty, CUT, Img } from '@/components/ui';
import { fmtDate, toArabicDigits } from '@/lib/client';
import { usePlatform } from '@/components/PlatformProvider';

const MAX = 600;
const STARTERS = ['شكرًا لكم يا حماة الوطن، فبسهركم ننام آمنين…', 'قلوبنا معكم في كل لحظة، ودعاؤنا يرافقكم…', 'أنتم فخرنا وعزّنا، ونعدكم أن نكون أوفياء لهذا الوطن…'];

export default function HeartsPage() {
  const { settings } = usePlatform();
  return (
    <div className="space-y-14">
      <header className="text-center">
        <p className="mb-2 text-sm text-silver">{settings.campaign_name}</p>
        <h1 className="section-title">قلوبنا معكم</h1>
        <p className="mx-auto mt-3 max-w-2xl text-silver">اكتبي رسالة وفاء لجنود الوطن؛ تُطوى الورقة وتدخل الظرف، ثم تُراجَع من إدارة المدرسة قبل أن تُعلَّق في جدار الوفاء.</p>
      </header>
      <RequireParticipant>{(p) => <Compose p={p} closed={!settings.letters_open} />}</RequireParticipant>
      <Wall />
    </div>
  );
}

type Phase = 'idle' | 'writing' | 'sending' | 'sent' | 'error';

function Compose({ p, closed }: { p: Participant; closed: boolean }) {
  const [text, setText] = useState('');
  const [show, setShow] = useState(p.consent);
  const [phase, setPhase] = useState<Phase>('idle');
  const [paperIn, setPaperIn] = useState<'hidden' | 'peek' | 'in'>('hidden');
  const [glow, setGlow] = useState(false);
  const [err, setErr] = useState('');
  const [hp, setHp] = useState('');
  const sheet = useRef<HTMLDivElement>(null);
  const env = useRef<HTMLDivElement>(null);
  const envWrap = useRef<HTMLDivElement>(null);
  const open = phase === 'writing' || phase === 'sending';

  function begin() {
    if (phase === 'idle') {
      setPhase('writing');
      setPaperIn('peek');
      sfx.tick();
    }
  }

  async function send() {
    if (text.trim().length < 5) return setErr('اكتبي رسالة لا تقل عن خمسة أحرف.');
    setErr('');
    setPhase('sending');
    sfx.whoosh();
    const req = api('/api/letters', { body: { id: p.id, token: p.token, body: text, show, hp } }).then(
      () => true,
      (e) => {
        setErr(e?.message === 'rate_limited' || e?.message === 'limit_reached' ? 'وصلتِ إلى الحد الأقصى من الرسائل.' : e?.message === 'closed' ? 'استقبال الرسائل متوقف حاليًا.' : 'تعذّر إرسال الرسالة، حاولي مرة أخرى.');
        return false;
      }
    );
    const el = sheet.current!;
    const er = env.current!.getBoundingClientRect();
    const sr = el.getBoundingClientRect();
    // 1) طيّ الورقة
    await animate(el, { scaleY: 0.34 }, { duration: 0.7, ease: [0.4, 0, 0.2, 1] });
    // 2) تصغيرها وتحريكها نحو فتحة الظرف
    const targetW = er.width * 0.66;
    const s = targetW / sr.width;
    const dx = er.left + er.width / 2 - (sr.left + sr.width / 2);
    const dy = er.top + er.height * 0.25 - (sr.top + sr.height / 2);
    await animate(el, { x: dx, y: dy, scaleX: s, scaleY: 0.34 * s * 1.1, opacity: 0.0 }, { duration: 0.95, ease: [0.5, 0, 0.2, 1] });
    // 3) تدخل الورقة الظرف
    setPaperIn('in');
    await new Promise((r) => setTimeout(r, 650));
    const ok = await req;
    if (!ok) {
      setPaperIn('peek');
      await animate(el, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }, { duration: 0.5 });
      return setPhase('error');
    }
    // 4) إغلاق الغطاء وختم الظرف
    setPhase('sent');
    setGlow(true);
    sfx.chime();
    await new Promise((r) => setTimeout(r, 900));
    animate(envWrap.current!, { y: -26 }, { duration: 1.1 });
  }

  function reset() {
    setText('');
    setPhase('idle');
    setPaperIn('hidden');
    setGlow(false);
    setErr('');
    if (sheet.current) animate(sheet.current, { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }, { duration: 0 });
    if (envWrap.current) animate(envWrap.current, { y: 0 }, { duration: 0 });
  }

  if (closed) return <Empty img="envelope" title="استقبال الرسائل متوقف حاليًا" hint="ستُعلن إدارة النشاط عند فتحه من جديد." />;

  return (
    <section className="mx-auto grid max-w-5xl items-start gap-8 lg:grid-cols-[22rem_1fr]">
      <div className="lg:sticky lg:top-24">
        <div className="mx-auto max-w-[19rem] pt-[48%] lg:max-w-none">
          <div ref={envWrap}>
            <motion.div animate={phase === 'idle' ? { y: [0, -6, 0] } : { y: 0 }} transition={phase === 'idle' ? { duration: 5, repeat: Infinity } : { duration: 0.3 }}>
              <Envelope ref={env} open={open} paper={paperIn} glow={glow} className="drop-shadow-[0_26px_26px_rgba(0,0,0,.5)]" />
            </motion.div>
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-silver">{phase === 'sent' ? 'أُغلق الظرف ووصلت رسالتك إلى الإدارة.' : 'ظرف الوفاء'}</p>
      </div>

      <div>
        <AnimatePresence mode="wait">
          {phase === 'sent' ? (
            <motion.div key="sent" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="glass p-8 text-center">
              <Img src={CUT('shield')} className="mx-auto mb-3 h-16 w-auto" />
              <h2 className="text-2xl font-bold">وصلت رسالتك، شكرًا لوفائك</h2>
              <p className="mx-auto mt-2 max-w-md text-silver">ستُراجعها إدارة المدرسة، وبعد اعتمادها تُعلَّق في جدار الوفاء وتُضيء قطعة في خريطة العز.</p>
              <button className="btn-primary mt-6" onClick={reset}>كتابة رسالة أخرى</button>
            </motion.div>
          ) : (
            <motion.div key="form" exit={{ opacity: 0 }}>
              <div ref={sheet} className="paper relative rounded-md p-5 sm:p-7" style={{ transformOrigin: 'center center' }}>
                <div className="mb-3 flex items-center justify-between text-sm text-petrol/80">
                  <span>إلى جنود الوطن المرابطين</span>
                  <span>{fmtDate(new Date().toISOString())}</span>
                </div>
                <textarea
                  value={text}
                  onFocus={begin}
                  onChange={(e) => {
                    begin();
                    setText(e.target.value.slice(0, MAX));
                  }}
                  disabled={phase === 'sending'}
                  rows={9}
                  maxLength={MAX}
                  aria-label="نص الرسالة"
                  placeholder="اكتبي رسالتك هنا…"
                  className="block w-full resize-none bg-transparent text-[17px] leading-[36px] text-petrol-shadow outline-none placeholder:text-petrol/40"
                />
                <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
                <div className="mt-2 flex items-center justify-between text-sm text-petrol/80">
                  <span>مع الدعاء والوفاء، {p.name}</span>
                  <span className="tabular-nums">{toArabicDigits(text.length)} / {toArabicDigits(MAX)}</span>
                </div>
              </div>

              {phase !== 'sending' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {STARTERS.map((s) => (
                    <button key={s} type="button" onClick={() => { begin(); setText((t) => (t ? t : s)); }} className="chip transition hover:border-pearl/60 hover:text-pearl">{s.slice(0, 26)}…</button>
                  ))}
                </div>
              )}

              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-silver/20 bg-white/[.03] p-3 text-sm text-silver">
                <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="mt-1 h-4 w-4 accent-[#b9c5c2]" />
                <span>أوافق على عرض اسمي مع رسالتي في جدار الوفاء وعلى الخريطة بعد الاعتماد.</span>
              </label>
              {err && <p role="alert" className="mt-3 rounded-lg border border-red-300/30 bg-red-900/20 px-3 py-2 text-sm text-red-100">{err}</p>}
              <button className="btn-primary mt-5 w-full sm:w-auto sm:px-12" disabled={phase === 'sending' || text.trim().length < 5} onClick={send}>
                {phase === 'sending' ? <Spinner /> : 'طيّ الرسالة وإرسالها'}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

/* ---------------------- جدار الوفاء ---------------------- */
function Wall() {
  const [letters, setLetters] = useState<WallLetter[] | null>(null);
  const [open, setOpen] = useState<WallLetter | null>(null);
  const { state } = usePlatform();
  const n = state?.counts.letters ?? 0;

  useEffect(() => {
    let live = true;
    api<{ letters: WallLetter[] }>('/api/letters?limit=120').then((r) => live && setLetters(r.letters)).catch(() => live && setLetters([]));
    return () => {
      live = false;
    };
  }, [n]);

  return (
    <section>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold silver-text sm:text-3xl">جدار الوفاء</h2>
          <p className="mt-1 text-sm text-silver">رسائل معتمدة من مجتمع المدرسة. اضغطي على أي بطاقة لقراءتها.</p>
        </div>
        <span className="chip">{toArabicDigits(n)} رسالة</span>
      </div>
      {letters === null ? (
        <div className="grid h-40 place-items-center"><Spinner className="h-7 w-7" /></div>
      ) : letters.length === 0 ? (
        <Empty img="envelope" title="لم تُعلَّق رسائل بعد" hint="ستظهر هنا الرسائل بعد مراجعتها واعتمادها." />
      ) : (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {letters.map((l, i) => (
            <motion.button
              key={l.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: (i % 6) * 0.05 }}
              whileHover={{ y: -4, rotate: i % 2 ? 0.6 : -0.6 }}
              onClick={() => setOpen(l)}
              className="paper mb-4 block w-full break-inside-avoid rounded-md p-5 text-start"
            >
              <Img src={CUT('envelope')} className="mb-2 h-8 w-auto" />
              <p className="line-clamp-5 whitespace-pre-line leading-8">{l.body}</p>
              <p className="mt-3 border-t border-petrol-shadow/15 pt-2 text-sm font-semibold text-petrol">{l.public_name ?? 'مشاركة وفاء'}</p>
            </motion.button>
          ))}
        </div>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} label="رسالة وفاء">
        {open && (
          <div className="paper -m-1 rounded-md p-6 sm:p-8">
            <Img src={CUT('envelope')} className="mb-3 h-10 w-auto" />
            <p className="whitespace-pre-line text-lg leading-9">{open.body}</p>
            <p className="mt-5 border-t border-petrol-shadow/20 pt-3 font-bold text-petrol">{open.public_name ?? 'مشاركة وفاء'}</p>
            <p className="text-xs text-petrol/70">{fmtDate(open.created_at)}</p>
          </div>
        )}
      </Modal>
    </section>
  );
}
