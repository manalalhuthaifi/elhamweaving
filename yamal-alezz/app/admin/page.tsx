'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { adm, errText, getAdminToken, setAdminToken } from '@/lib/admin-client';
import { Spinner, LOGO } from '@/components/ui';
import { AdminApp } from '@/components/admin/AdminApp';

export default function AdminPage() {
  const [email, setEmail] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!getAdminToken()) return setChecking(false);
    adm<{ email: string }>('me').then((r) => setEmail(r.email)).catch(() => setAdminToken(null)).finally(() => setChecking(false));
  }, []);

  if (checking) return <div className="grid min-h-dvh place-items-center"><Spinner className="h-8 w-8" /></div>;
  if (!email) return <Login onDone={setEmail} />;
  return <AdminApp email={email} onLogout={() => { setAdminToken(null); setEmail(null); }} />;
}

function Login({ onDone }: { onDone: (e: string) => void }) {
  const [e, setE] = useState('');
  const [p, setP] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function go(ev: React.FormEvent) {
    ev.preventDefault();
    setBusy(true); setErr('');
    try {
      const r = await api<{ token: string }>('/api/admin/login', { body: { email: e.trim(), password: p } });
      setAdminToken(r.token);
      const me = await adm<{ email: string }>('me');
      onDone(me.email);
    } catch (x: any) {
      setAdminToken(null);
      setErr(x?.message === 'not_configured' ? 'الخدمة غير مهيأة بعد (راجعي ملف README).' : errText(x));
    } finally { setBusy(false); }
  }
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <form onSubmit={go} className="glass w-full max-w-sm space-y-4 p-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LOGO.ezz} alt="يا مال العز" className="mx-auto h-24 w-auto" />
        <h1 className="text-center text-xl font-bold">لوحة الإدارة</h1>
        <div><label className="label" htmlFor="a-e">البريد الإلكتروني</label><input id="a-e" type="email" dir="ltr" autoComplete="username" className="field" value={e} onChange={(x) => setE(x.target.value)} required /></div>
        <div><label className="label" htmlFor="a-p">كلمة المرور</label><input id="a-p" type="password" dir="ltr" autoComplete="current-password" className="field" value={p} onChange={(x) => setP(x.target.value)} required /></div>
        {err && <p role="alert" className="rounded-lg border border-red-300/30 bg-red-900/20 px-3 py-2 text-sm text-red-100">{err}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? <Spinner /> : 'تسجيل الدخول'}</button>
      </form>
    </main>
  );
}
