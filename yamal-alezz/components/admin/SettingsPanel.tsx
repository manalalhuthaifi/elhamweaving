'use client';
import { useEffect, useRef, useState } from 'react';
import { adm, errText } from '@/lib/admin-client';
import { DEFAULT_SETTINGS, type Settings } from '@/lib/types';
import { Spinner } from '@/components/ui';
import { Card, Loading, useLoad } from './common';

export function SettingsPanel() {
  const { data, err, reload } = useLoad(() => adm<any>('overview'));
  const [s, setS] = useState<Settings | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  useEffect(() => { if (data) setS({ ...DEFAULT_SETTINGS, ...data.state.settings }); }, [data]);
  if (!data || !s) return <Loading err={err} />;
  const set = (p: Partial<Settings>) => setS((x) => ({ ...x!, ...p }));
  const num = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) => set({ [k]: Number(e.target.value) } as any);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      const patch: any = { ...s };
      delete patch.tile_count_dummy;
      await adm('settings-save', { body: { patch } });
      setMsg({ ok: true, t: 'تم حفظ الإعدادات.' });
      reload();
    } catch (x) { setMsg({ ok: false, t: errText(x) }); } finally { setBusy(false); }
  }
  const siteUrl = s.site_url || (typeof window !== 'undefined' ? window.location.origin : '');

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <Card title="إعدادات الحملة">
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">عدد قطع الخريطة</label><input type="number" min={20} max={600} className="field" value={s.tile_count} onChange={num('tile_count')} /><p className="mt-1 text-xs text-silver">تغييره يعيد توزيع القطع المضاءة تلقائيًا.</p></div>
            <div><label className="label">الهدف (عدد المشاركات للاكتمال)</label><input type="number" min={1} className="field" value={s.target} onChange={num('target')} /></div>
            <div><label className="label">الحد الأقصى لكل مشاركة من كل نوع</label><input type="number" min={1} max={10} className="field" value={s.per_kind_limit} onChange={num('per_kind_limit')} /></div>
            <div><label className="label">عدد أسئلة التحدي</label><input type="number" min={3} max={30} className="field" value={s.challenge_count} onChange={num('challenge_count')} /></div>
            <div><label className="label">مدة عرض كل رسالة في العرض المباشر (ثانية)</label><input type="number" min={4} max={60} className="field" value={s.live_letter_seconds} onChange={num('live_letter_seconds')} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><label className="label">اسم الحملة</label><input className="field" value={s.campaign_name} onChange={(e) => set({ campaign_name: e.target.value })} /></div>
            <div><label className="label">اسم البرنامج</label><input className="field" value={s.program_name} onChange={(e) => set({ program_name: e.target.value })} /></div>
            <div><label className="label">اسم المدرسة</label><input className="field" value={s.school_name} onChange={(e) => set({ school_name: e.target.value })} /></div>
            <div><label className="label">المشرفات</label><input className="field" value={s.supervisors} onChange={(e) => set({ supervisors: e.target.value })} /></div>
            <div className="sm:col-span-2"><label className="label">رابط المنصة (لرمز QR)</label><input dir="ltr" className="field" value={s.site_url} onChange={(e) => set({ site_url: e.target.value })} placeholder="https://your-site.vercel.app" /></div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {([['letters_open', 'استقبال رسائل الوفاء'], ['drawings_open', 'استقبال الرسومات'], ['auto_count_challenge', 'احتساب التحدي تلقائيًا في الخريطة'], ['certificates_self', 'السماح للمشاركة بتنزيل شهادتها']] as const).map(([k, l]) => (
              <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={s[k]} onChange={(e) => set({ [k]: e.target.checked } as any)} className="accent-[#b9c5c2]" />{l}</label>
            ))}
          </div>
          {msg && <p role="alert" className={`rounded-lg border px-3 py-2 text-sm ${msg.ok ? 'border-pearl/30 bg-pearl/10' : 'border-red-300/30 bg-red-900/20 text-red-100'}`}>{msg.t}</p>}
          <button className="btn-primary" disabled={busy}>{busy ? <Spinner /> : 'حفظ الإعدادات'}</button>
        </form>
      </Card>
      <QrCard url={siteUrl} />
    </div>
  );
}

function QrCard({ url }: { url: string }) {
  const [png, setPng] = useState('');
  const [svg, setSvg] = useState('');
  const ref = useRef(0);
  useEffect(() => {
    const k = ++ref.current;
    if (!/^https?:\/\//.test(url)) { setPng(''); return; }
    import('qrcode').then(async (Q) => {
      const opt = { margin: 2, color: { dark: '#0D5055', light: '#FFFFFF' }, errorCorrectionLevel: 'H' as const };
      const [p, v] = await Promise.all([Q.toDataURL(url, { ...opt, width: 1024 }), Q.toString(url, { ...opt, type: 'svg' })]);
      if (k === ref.current) { setPng(p); setSvg(v); }
    });
  }, [url]);
  const dl = (href: string, name: string) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click(); };
  return (
    <Card title="رمز QR للمنصة">
      {png ? (
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={png} alt="رمز QR لرابط المنصة" className="mx-auto w-56 rounded-lg bg-white p-2" />
          <p dir="ltr" className="mt-2 break-all text-xs text-silver">{url}</p>
          <div className="mt-3 flex justify-center gap-2">
            <button className="btn-primary btn-sm" onClick={() => dl(png, 'yamal-qr.png')}>تنزيل PNG</button>
            <button className="btn-ghost btn-sm" onClick={() => dl(URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), 'yamal-qr.svg')}>تنزيل SVG</button>
          </div>
        </div>
      ) : <p className="text-silver">أدخلي رابط المنصة الكامل (يبدأ بـ https://) وسيظهر الرمز هنا.</p>}
    </Card>
  );
}
