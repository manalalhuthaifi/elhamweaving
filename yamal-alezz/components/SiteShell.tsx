'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { CinematicBg } from './Bg';
import { CUT, Img, LOGO, OfficialLogos, SoundToggle } from './ui';
import { usePlatform } from './PlatformProvider';
import { useParticipant } from '@/lib/client';

export const NAV = [
  { href: '/map', label: 'خريطة العز', img: 'map' },
  { href: '/challenge', label: 'تحدي الاعتزاز', img: 'shield' },
  { href: '/hearts', label: 'قلوبنا معكم', img: 'envelope' },
  { href: '/brush', label: 'ريشة وفاء', img: 'palette' },
  { href: '/gallery', label: 'معرض الاعتزاز', img: 'skyline' },
  { href: '/medal', label: 'وسام العز', img: 'medal' },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { settings } = usePlatform();
  const { participant } = useParticipant();
  return (
    <div className="relative min-h-dvh">
      <CinematicBg variant="site" />
      <header className="sticky top-0 z-40 border-b border-silver/10 bg-[#0a2c2f]/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="العودة إلى الافتتاحية">
            <Img src={LOGO.ezz} alt="يا مال العز" className="h-11 w-auto" />
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="أقسام المنصة">
            {NAV.map((n) => {
              const active = path === n.href;
              return (
                <Link key={n.href} href={n.href} className={`group relative flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition ${active ? 'text-pearl' : 'text-silver hover:text-pearl'}`}>
                  {active && <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full border border-silver/30 bg-white/10" transition={{ type: 'spring', damping: 30, stiffness: 320 }} />}
                  <Img src={CUT(n.img)} className="h-6 w-6 object-contain" />
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-3">
            {participant && <span className="hidden max-w-[10rem] truncate text-sm text-silver xl:block">{participant.name}</span>}
            <OfficialLogos size="sm" className="hidden md:flex" />
            <SoundToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 pb-32 pt-8 sm:px-6 lg:pb-16">{children}</main>

      <footer className="mx-auto hidden max-w-7xl px-6 pb-10 text-center text-sm text-silver/80 lg:block">
        <p>{settings.school_name} · {settings.program_name}</p>
        <p className="mt-1 text-silver/60">إعداد النشاط الطلابي: {settings.supervisors}</p>
      </footer>

      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-silver/15 bg-[#0a2c2f]/88 backdrop-blur-xl lg:hidden" aria-label="أقسام المنصة">
        <ul className="mx-auto grid max-w-xl grid-cols-6">
          {NAV.map((n) => {
            const active = path === n.href;
            return (
              <li key={n.href}>
                <Link href={n.href} className={`flex flex-col items-center gap-0.5 px-1 py-2 text-[10.5px] leading-tight transition ${active ? 'text-pearl' : 'text-silver/75'}`}>
                  <Img src={CUT(n.img)} className={`h-7 w-7 object-contain transition ${active ? 'scale-110 drop-shadow-[0_0_8px_rgba(245,247,244,.55)]' : 'opacity-75'}`} />
                  <span className="text-center">{n.label.replace('تحدي ', '').replace('معرض ', '')}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
