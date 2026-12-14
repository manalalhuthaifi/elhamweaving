'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, Reorder } from 'framer-motion';
import { api } from '@/lib/client';
import { sfx } from '@/lib/sound';
import { CUTOUT_LABEL, type Participant, type PublicQuestion } from '@/lib/types';
import { RequireParticipant } from '@/components/RequireParticipant';
import { MedalReveal } from '@/components/MedalReveal';
import { CUT, Img, NotConfigured, Spinner } from '@/components/ui';
import { toArabicDigits } from '@/lib/client';

type Result = { q: string; ok: boolean; tries: number };
const CAT: Record<string, string> = { ksa: 'المملكة', history: 'التاريخ الوطني', etizaz: 'برنامج اعتزاز', soldiers: 'جنود الوطن', responsibility: 'المسؤولية الوطنية', security: 'أمن الوطن', general: 'عام' };

export default function ChallengePage() {
  return (
    <RequireParticipant>{(p) => <Challenge p={p} />}</RequireParticipant>
  );
}

function Challenge({ p }: { p: Participant }) {
  const [phase, setPhase] = useState<'intro' | 'loading' | 'play' | 'done' | 'error'>('intro');
  const [qs, setQs] = useState<PublicQuestion[]>([]);
  const [i, setI] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [final, setFinal] = useState<{ score: number; total: number; first: boolean; status?: string } | null>(null);
  const [err, setErr] = useState('');

  async function start() {
    setPhase('loading');
    setErr('');
    try {
      const r = await api<{ questions: PublicQuestion[] }>('/api/questions');
      if (!r.questions.length) {
        setErr('empty');
        return setPhase('error');
      }
      setQs(r.questions);
      setI(0);
      setResults([]);
      setFinal(null);
      setPhase('play');
    } catch (e: any) {
      setErr(e?.message ?? 'error');
      setPhase('error');
    }
  }

  const answered = useCallback(
    async (res: Result) => {
      const all = [...results, res];
      setResults(all);
      if (i + 1 < qs.length) return setI(i + 1);
      setPhase('loading');
      try {
        const f = await api<any>('/api/challenge/finish', { body: { id: p.id, token: p.token, results: all } });
        setFinal(f);
        setPhase('done');
      } catch (e: any) {
        setErr(e?.message ?? 'error');
        setPhase('error');
      }
    },
    [i, qs.length, results, p.id, p.token]
  );

  if (err === 'not_configured') return <NotConfigured />;

  return (
    <div className="mx-auto max-w-3xl">
      <AnimatePresence mode="wait">
        {phase === 'intro' && (
          <motion.section key="intro" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-center">
            <Img src={CUT('shield')} className="mx-auto h-36 w-auto animate-floaty drop-shadow-[0_18px_28px_rgba(0,0,0,.5)]" />
            <h1 className="section-title mt-5">تحدي الاعتزاز</h1>
            <p className="mx-auto mt-3 max-w-xl text-silver">أسئلة متنوعة عن المملكة وتاريخها الوطني وبرنامج اعتزاز وجهود جنود الوطن والمسؤولية الوطنية. عند الإجابة الصحيحة تُضاء إجابتك بالفضي، وعند الخطأ يظهر توضيح وتُتاح لك المحاولة مجددًا.</p>
            <div className="mx-auto mt-6 grid max-w-xl grid-cols-2 gap-2 sm:grid-cols-4">
              {['اختيار من متعدد', 'صح أو خطأ', 'مطابقة الصور', 'ترتيب المعلومات'].map((t) => (
                <span key={t} className="chip justify-center py-2">{t}</span>
              ))}
            </div>
            <button onClick={start} className="btn-primary mt-8 px-10 py-4 text-lg">ابدئي التحدي</button>
            <p className="mt-4 text-sm text-silver/80">المشاركة: {p.name}</p>
          </motion.section>
        )}

        {phase === 'loading' && (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid min-h-[40vh] place-items-center"><Spinner className="h-9 w-9" /></motion.div>
        )}

        {phase === 'error' && (
          <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass p-8 text-center">
            <p className="text-lg font-semibold">{err === 'empty' ? 'لا توجد أسئلة معتمدة حاليًا.' : 'تعذّر إتمام العملية.'}</p>
            <p className="mt-2 text-sm text-silver">{err === 'empty' ? 'ستضيف إدارة النشاط الأسئلة المعتمدة قريبًا.' : 'يرجى المحاولة مرة أخرى.'}</p>
            <button className="btn-primary mt-5" onClick={() => setPhase('intro')}>رجوع</button>
          </motion.div>
        )}

        {phase === 'play' && qs[i] && (
          <motion.section key={`q-${qs[i].id}`} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} transition={{ duration: 0.35 }}>
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between text-sm text-silver">
                <span>السؤال {toArabicDigits(i + 1)} من {toArabicDigits(qs.length)}</span>
                <span className="chip">{CAT[qs[i].category] ?? 'عام'}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-petrol-shadow/80">
                <motion.div className="h-full rounded-full bg-gradient-to-l from-silver to-pearl" animate={{ width: `${(i / qs.length) * 100}%` }} transition={{ duration: 0.6 }} />
              </div>
            </div>
            <Question key={qs[i].id} q={qs[i]} last={i + 1 === qs.length} onDone={answered} />
          </motion.section>
        )}

        {phase === 'done' && final && (
          <motion.section key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
            <MedalReveal />
            <h2 className="section-title -mt-4">أحسنتِ يا {p.name.split(' ')[0]}</h2>
            <p className="mt-2 text-xl text-pearl">نتيجتك: <span className="font-bold tabular-nums">{toArabicDigits(final.score)}</span> من <span className="tabular-nums">{toArabicDigits(final.total)}</span></p>
            <p className="mx-auto mt-3 max-w-lg text-silver">
              {final.first ? (final.status === 'approved' ? 'أُضيئت قطعة جديدة في خريطة العز باسم مشاركتك.' : 'سُجّلت مشاركتك وستُحتسب بعد الاعتماد.') : 'سُجّلت نتيجتك الجديدة. مشاركتك الأولى محتسبة في الخريطة مسبقًا.'}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/map" className="btn-primary">شاهدي خريطة العز</Link>
              <Link href="/medal" className="btn-ghost">وسامي وشهادتي</Link>
              <button onClick={start} className="btn-ghost">إعادة التحدي</button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Question({ q, last, onDone }: { q: PublicQuestion; last: boolean; onDone: (r: Result) => void }) {
  const [tries, setTries] = useState(0);
  const [status, setStatus] = useState<'idle' | 'checking' | 'wrong' | 'right'>('idle');
  const [explain, setExplain] = useState('');
  const [firstOk, setFirstOk] = useState<boolean | null>(null);
  const [shake, setShake] = useState(0);

  const check = useCallback(
    async (response: unknown) => {
      setStatus('checking');
      try {
        const r = await api<{ correct: boolean; explanation: string }>('/api/questions/check', { body: { id: q.id, response } });
        const n = tries + 1;
        setTries(n);
        setExplain(r.explanation);
        if (firstOk === null) setFirstOk(r.correct);
        if (r.correct) {
          sfx.chime();
          setStatus('right');
        } else {
          sfx.soft();
          setShake((s) => s + 1);
          setStatus('wrong');
        }
        return r.correct;
      } catch {
        setStatus('idle');
        return false;
      }
    },
    [q.id, tries, firstOk]
  );

  return (
    <motion.div
      key={shake}
      animate={status === 'wrong' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
      transition={{ duration: 0.45 }}
      className={`glass relative p-5 transition-shadow duration-500 sm:p-8 ${status === 'right' ? 'shadow-[0_0_0_2px_rgba(245,247,244,.85),0_0_50px_rgba(245,247,244,.35)]' : ''}`}
    >
      <h2 className="mb-6 text-xl font-bold leading-9 sm:text-2xl">{q.prompt}</h2>

      {q.type === 'mcq' && <Mcq q={q} status={status} onPick={check} onRetry={() => setStatus('idle')} />}
      {q.type === 'tf' && <Tf status={status} onPick={check} onRetry={() => setStatus('idle')} />}
      {q.type === 'match' && <Match q={q} status={status} onSubmit={check} onRetry={() => setStatus('idle')} />}
      {q.type === 'order' && <Order q={q} status={status} onSubmit={check} />}

      <AnimatePresence>
        {(status === 'right' || status === 'wrong') && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`mt-6 rounded-xl border p-4 ${status === 'right' ? 'border-pearl/50 bg-pearl/10' : 'border-silver/25 bg-white/[.04]'}`} role="status">
            <p className="font-bold">{status === 'right' ? 'إجابة صحيحة، أحسنتِ!' : 'لنتعلّم معًا'}</p>
            {explain && <p className="mt-1 leading-7 text-silver">{explain}</p>}
            <div className="mt-4 flex flex-wrap gap-3">
              {status === 'wrong' && <button className="btn-primary btn-sm" onClick={() => setStatus('idle')}>حاولي مجددًا</button>}
              {status === 'right' && <button className="btn-primary btn-sm" onClick={() => onDone({ q: q.id, ok: firstOk === true, tries })}>{last ? 'إنهاء التحدي' : 'السؤال التالي'}</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Mcq({ q, status, onPick, onRetry }: { q: PublicQuestion; status: string; onPick: (r: string) => Promise<boolean>; onRetry: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [wrongs, setWrongs] = useState<string[]>([]);
  const locked = status === 'checking' || status === 'right';
  return (
    <div className="grid gap-3" role="radiogroup">
      {q.options!.map((o) => {
        const isWrong = wrongs.includes(o);
        const isRight = status === 'right' && picked === o;
        return (
          <button
            key={o}
            role="radio"
            aria-checked={picked === o}
            disabled={locked || isWrong}
            onClick={async () => {
              if (status === 'wrong') onRetry();
              setPicked(o);
              const ok = await onPick(o);
              if (!ok) setWrongs((w) => [...w, o]);
            }}
            className={`rounded-xl border px-5 py-4 text-start text-[16px] leading-7 transition ${isRight ? 'border-pearl bg-pearl/20 font-semibold shadow-silver' : isWrong ? 'border-silver/15 bg-white/[.02] text-silver/40 line-through' : 'border-silver/25 bg-white/[.04] hover:border-pearl/60 hover:bg-white/[.09]'}`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Tf({ status, onPick, onRetry }: { status: string; onPick: (r: boolean) => Promise<boolean>; onRetry: () => void }) {
  const [picked, setPicked] = useState<boolean | null>(null);
  const [wrong, setWrong] = useState<boolean | null>(null);
  const locked = status === 'checking' || status === 'right';
  return (
    <div className="grid grid-cols-2 gap-4">
      {[true, false].map((v) => (
        <button
          key={String(v)}
          disabled={locked || wrong === v}
          onClick={async () => {
            if (status === 'wrong') onRetry();
            setPicked(v);
            const ok = await onPick(v);
            if (!ok) setWrong(v);
          }}
          className={`rounded-2xl border py-7 text-2xl font-bold transition ${status === 'right' && picked === v ? 'border-pearl bg-pearl/20 shadow-silver' : wrong === v ? 'border-silver/15 bg-white/[.02] text-silver/40' : 'border-silver/25 bg-white/[.04] hover:border-pearl/60 hover:bg-white/[.09]'}`}
        >
          {v ? 'صح' : 'خطأ'}
        </button>
      ))}
    </div>
  );
}

function Match({ q, status, onSubmit, onRetry }: { q: PublicQuestion; status: string; onSubmit: (r: { img: string; label: string }[]) => Promise<boolean>; onRetry: () => void }) {
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [active, setActive] = useState<string | null>(null);
  const used = new Set(Object.values(pairs));
  const full = Object.keys(pairs).length === q.images!.length;
  const locked = status === 'checking' || status === 'right';
  return (
    <div>
      <p className="mb-3 text-sm text-silver">اختاري الصورة ثم اختاري ما يطابقها.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {q.images!.map((img) => (
          <button
            key={img}
            disabled={locked}
            onClick={() => {
              if (status === 'wrong') onRetry();
              if (pairs[img]) setPairs(({ [img]: _, ...r }) => r);
              setActive(img);
            }}
            className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition ${active === img ? 'border-pearl bg-pearl/15 shadow-silver' : 'border-silver/25 bg-white/[.04] hover:bg-white/[.09]'}`}
            aria-label={CUTOUT_LABEL[img] ?? img}
          >
            <Img src={CUT(img)} className="h-20 w-full object-contain" />
            <span className={`min-h-[2.2rem] rounded-md px-2 py-1 text-center text-xs leading-5 ${pairs[img] ? 'bg-pearl/20 text-pearl' : 'text-silver/60'}`}>{pairs[img] ?? '—'}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {q.labels!.map((l) => (
          <button
            key={l}
            disabled={locked || used.has(l) || !active}
            onClick={() => {
              if (!active) return;
              setPairs((p) => ({ ...p, [active]: l }));
              setActive(null);
            }}
            className={`rounded-full border px-4 py-2 text-sm transition ${used.has(l) ? 'border-silver/10 text-silver/30' : 'border-silver/30 bg-white/[.05] hover:border-pearl/70 hover:bg-white/[.12] disabled:opacity-60'}`}
          >
            {l}
          </button>
        ))}
      </div>
      <button className="btn-primary mt-5" disabled={!full || locked} onClick={() => onSubmit(Object.entries(pairs).map(([img, label]) => ({ img, label })))}>
        تحقّقي من إجابتي
      </button>
    </div>
  );
}

function Order({ q, status, onSubmit }: { q: PublicQuestion; status: string; onSubmit: (r: string[]) => Promise<boolean> }) {
  const [items, setItems] = useState<string[]>(q.items!);
  const locked = status === 'checking' || status === 'right';
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const x = [...items];
    [x[i], x[j]] = [x[j], x[i]];
    setItems(x);
  };
  return (
    <div>
      <p className="mb-3 text-sm text-silver">اسحبي البطاقات أو استخدمي الأسهم لترتيبها.</p>
      <Reorder.Group axis="y" values={items} onReorder={locked ? () => {} : setItems} className="space-y-2">
        {items.map((it, i) => (
          <Reorder.Item key={it} value={it} dragListener={!locked} className="flex cursor-grab items-center gap-3 rounded-xl border border-silver/25 bg-petrol-shadow/80 px-4 py-3 active:cursor-grabbing" whileDrag={{ scale: 1.02, boxShadow: '0 12px 30px rgba(0,0,0,.45)' }}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pearl/15 text-sm font-bold tabular-nums">{toArabicDigits(i + 1)}</span>
            <span className="flex-1 leading-7">{it}</span>
            <span className="flex flex-col">
              <button aria-label="تحريك للأعلى" disabled={locked || i === 0} onClick={() => move(i, -1)} className="px-2 py-0.5 text-silver hover:text-pearl disabled:opacity-25"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 15l6-6 6 6" /></svg></button>
              <button aria-label="تحريك للأسفل" disabled={locked || i === items.length - 1} onClick={() => move(i, 1)} className="px-2 py-0.5 text-silver hover:text-pearl disabled:opacity-25"><svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg></button>
            </span>
          </Reorder.Item>
        ))}
      </Reorder.Group>
      <button className="btn-primary mt-5" disabled={locked} onClick={() => onSubmit(items)}>تحقّقي من الترتيب</button>
    </div>
  );
}
