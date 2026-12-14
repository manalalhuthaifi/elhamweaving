'use client';
import { useState } from 'react';
import { LOGO } from '@/components/ui';
import { Overview } from './Overview';
import { Letters, Drawings } from './Reviews';
import { Questions } from './Questions';
import { GalleryAdmin } from './GalleryAdmin';
import { People } from './People';
import { SettingsPanel } from './SettingsPanel';

const TABS = [
  ['overview', 'نظرة عامة'], ['letters', 'رسائل الوفاء'], ['drawings', 'الرسومات'], ['questions', 'الأسئلة'], ['gallery', 'معرض الاعتزاز'], ['people', 'المشاركون والشهادات'], ['settings', 'الإعدادات وQR'],
] as const;

export function AdminApp({ email, onLogout }: { email: string; onLogout: () => void }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('overview');
  return (
    <div className="mx-auto min-h-dvh max-w-7xl px-3 pb-16 pt-4 sm:px-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={LOGO.ezz} alt="" className="h-12 w-auto" />
          <div><h1 className="text-lg font-bold">لوحة إدارة الحملة</h1><p className="text-xs text-silver" dir="ltr">{email}</p></div>
        </div>
        <div className="flex gap-2">
          <a href="/live" target="_blank" rel="noreferrer" className="btn-ghost btn-sm">وضع العرض المباشر</a>
          <a href="/map" target="_blank" rel="noreferrer" className="btn-ghost btn-sm">المنصة</a>
          <button onClick={onLogout} className="btn-ghost btn-sm">خروج</button>
        </div>
      </header>
      <nav className="no-scrollbar -mx-3 mb-5 flex gap-2 overflow-x-auto px-3" role="tablist" aria-label="أقسام الإدارة">
        {TABS.map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`shrink-0 rounded-full border px-4 py-2 text-sm transition ${tab === id ? 'border-pearl/80 bg-pearl/15 text-pearl' : 'border-silver/25 text-silver hover:bg-white/[.07]'}`}>{l}</button>
        ))}
      </nav>
      <div role="tabpanel">
        {tab === 'overview' && <Overview />}
        {tab === 'letters' && <Letters />}
        {tab === 'drawings' && <Drawings />}
        {tab === 'questions' && <Questions />}
        {tab === 'gallery' && <GalleryAdmin />}
        {tab === 'people' && <People />}
        {tab === 'settings' && <SettingsPanel />}
      </div>
    </div>
  );
}
