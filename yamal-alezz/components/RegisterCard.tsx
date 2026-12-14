'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, saveParticipant } from '@/lib/client';
import { ROLE_LABEL, STAGES, type Participant, type Role } from '@/lib/types';
import { CUT, Img, Spinner } from './ui';

const MSG: Record<string, string> = {
  name_required: 'يرجى كتابة الاسم (حرفان على الأقل).',
  stage_required: 'يرجى اختيار المرحلة الدراسية.',
  class_required: 'يرجى كتابة الفصل.',
  rate_limited: 'محاولات كثيرة، يرجى الانتظار قليلًا ثم المحاولة.',
  not_configured: 'المنصة غير مهيّأة بعد. يرجى مراجعة إدارة النشاط.',
};

export function RegisterCard({ onDone, compact = false }: { onDone: (p: Participant) => void; compact?: boolean }) {
  const [role, setRole] = useState<Role>('student');
  const [name, setName] = useState('');
  const [stage, setStage] = useState('');
  const [cls, setCls] = useState('');
  const [consent, setConsent] = useState(false);
  const [hp, setHp] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (name.trim().length < 2) return setErr(MSG.name_required);
    if (role === 'student' && !stage) return setErr(MSG.stage_required);
    if (role === 'student' && !cls.trim()) return setErr(MSG.class_required);
    setBusy(true);
    try {
      const r = await api<{ id: string; token: string }>('/api/register', { body: { name, role, stage: role === 'student' ? stage : null, class_name: role === 'student' ? cls : null, consent, hp } });
      const p: Participant = { id: r.id, token: r.token, name: name.trim(), role, stage: role === 'student' ? stage : null, class_name: role === 'student' ? cls.trim() : null, consent };
      saveParticipant(p);
      onDone(p);
    } catch (ex: any) {
      setErr(MSG[ex?.message] ?? 'تعذّر التسجيل الآن، يرجى المحاولة مرة أخرى.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.form onSubmit={submit} className="relative" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} noValidate>
      <div className="mb-5 flex items-center gap-4">
        <Img src={CUT('shield')} className="h-16 w-auto drop-shadow-[0_8px_18px_rgba(0,0,0,.5)]" />
        <div>
          <h2 className="text-2xl font-bold silver-text">بطاقة المشاركة</h2>
          <p className="text-sm text-silver">سجّلي بياناتك مرة واحدة، وتبقى محفوظة أثناء تنقّلك بين الأقسام.</p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="صفة المشاركة">
        {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={role === r}
            onClick={() => setRole(r)}
            className={`rounded-xl border px-2 py-2.5 text-[13px] font-medium leading-tight transition ${role === r ? 'border-pearl/80 bg-pearl/15 text-pearl shadow-silver' : 'border-silver/25 bg-white/[.03] text-silver hover:bg-white/[.07]'}`}
          >
            {ROLE_LABEL[r]}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="reg-name">{role === 'student' ? 'اسم الطالبة' : 'الاسم'}</label>
          <input id="reg-name" className="field" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" placeholder="الاسم الثنائي أو الثلاثي" />
        </div>
        {role === 'student' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="reg-stage">المرحلة الدراسية</label>
              <select id="reg-stage" className="field appearance-none" value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="">اختاري</option>
                {STAGES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="reg-class">الفصل</label>
              <input id="reg-class" className="field" value={cls} onChange={(e) => setCls(e.target.value)} maxLength={12} placeholder="مثال: 3/ب" />
            </div>
          </div>
        )}
        <input tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" value={hp} onChange={(e) => setHp(e.target.value)} name="website" />
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-silver/20 bg-white/[.03] p-3 text-sm text-silver">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-4 w-4 accent-[#b9c5c2]" />
          <span>أوافق على عرض اسمي (ورسالتي إن وُجدت) على المنصة بعد مراجعة إدارة المدرسة واعتمادها. وبدون الموافقة تُحتسب مشاركتي دون ظهور اسمي.</span>
        </label>
      </div>

      {err && <p role="alert" className="mt-4 rounded-lg border border-red-300/30 bg-red-900/20 px-3 py-2 text-sm text-red-100">{err}</p>}

      <button type="submit" disabled={busy} className={`btn-primary mt-5 w-full ${compact ? '' : 'py-3.5 text-base'}`}>
        {busy ? <Spinner /> : 'حفظ والمتابعة'}
      </button>
    </motion.form>
  );
}
