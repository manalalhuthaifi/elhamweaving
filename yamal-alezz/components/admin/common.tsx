'use client';
import { useEffect, useState } from 'react';
import { Spinner } from '@/components/ui';
import { errText } from '@/lib/admin-client';

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState('');
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    setErr('');
    fn().then((d) => live && setData(d)).catch((e) => live && setErr(errText(e)));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, err, reload: () => setN((x) => x + 1), setData };
}
export const Loading = ({ err }: { err?: string }) => <div className="grid h-40 place-items-center text-silver">{err ? <p role="alert">{err}</p> : <Spinner className="h-7 w-7" />}</div>;
export const Card = ({ title, children, actions }: { title?: string; children: React.ReactNode; actions?: React.ReactNode }) => (
  <section className="glass p-4 sm:p-5">
    {(title || actions) && <div className="mb-3 flex flex-wrap items-center justify-between gap-2">{title && <h2 className="text-lg font-bold">{title}</h2>}{actions}</div>}
    {children}
  </section>
);
export const Stat = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="rounded-xl border border-silver/15 bg-white/[.04] p-4"><div className="text-3xl font-bold silver-text">{value}</div><div className="mt-1 text-sm text-silver">{label}</div></div>
);
export const STATUS: Record<string, string> = { pending: 'قيد المراجعة', approved: 'معتمدة', rejected: 'مرفوضة' };
export function Filter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-2">
      {[['pending', 'قيد المراجعة'], ['approved', 'المعتمدة'], ['rejected', 'المرفوضة']].map(([k, l]) => (
        <button key={k} onClick={() => onChange(k)} className={`rounded-full border px-3 py-1 text-sm ${value === k ? 'border-pearl/80 bg-pearl/15' : 'border-silver/25 text-silver'}`}>{l}</button>
      ))}
    </div>
  );
}
export const roleLabel = (r: string) => (r === 'student' ? 'طالبة' : r === 'family' ? 'أسرة' : 'منسوبة');
