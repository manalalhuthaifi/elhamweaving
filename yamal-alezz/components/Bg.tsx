'use client';

const DUST = [
  { l: 8, b: 12, d: 14, s: 0 }, { l: 18, b: 40, d: 18, s: 3 }, { l: 27, b: 22, d: 16, s: 6 }, { l: 36, b: 55, d: 20, s: 2 },
  { l: 44, b: 18, d: 15, s: 8 }, { l: 53, b: 48, d: 19, s: 5 }, { l: 61, b: 30, d: 17, s: 1 }, { l: 70, b: 62, d: 21, s: 9 },
  { l: 78, b: 20, d: 16, s: 4 }, { l: 86, b: 44, d: 18, s: 7 }, { l: 93, b: 28, d: 22, s: 10 }, { l: 14, b: 70, d: 19, s: 12 },
];

/** خلفية سينمائية: صورة الجندي + ضباب وإضاءة وغبار ناعم */
export function CinematicBg({ variant = 'site' }: { variant?: 'hero' | 'site' | 'plain' }) {
  const hero = variant === 'hero';
  return (
    <div aria-hidden className="fixed inset-0 -z-10 overflow-hidden bg-petrol-shadow">
      {hero && <div className="absolute inset-0 bg-gradient-to-b from-petrol via-petrol-mid/70 to-petrol-shadow md:hidden" />}
      {variant !== 'plain' && (
        <picture>
          <source media="(max-width: 900px)" srcSet="/assets/bg/soldier-sm.webp" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/bg/soldier.webp"
            alt=""
            fetchPriority={hero ? 'high' : 'low'}
            className={`absolute w-full object-cover ${hero ? 'animate-kenburns bottom-0 h-[60%] object-[88%_35%] [mask-image:linear-gradient(to_bottom,transparent,black_30%)] md:inset-0 md:h-full md:object-[72%_50%] md:[mask-image:none]' : 'inset-0 h-full object-[82%_50%] opacity-[.42] scale-110 blur-[2px]'}`}
          />
        </picture>
      )}
      <div className={`absolute inset-0 ${hero ? 'bg-gradient-to-l from-transparent via-petrol-shadow/20 to-petrol-shadow/85' : 'bg-gradient-to-b from-petrol-shadow/80 via-petrol-shadow/70 to-[#0b2c2e]'}`} />
      <div className="fog fog-a animate-drift" />
      <div className="fog fog-b animate-drift-slow" />
      <div className="beam" />
      {DUST.map((p, i) => (
        <span key={i} className="dust" style={{ left: `${p.l}%`, bottom: `${p.b}%`, animationDuration: `${p.d}s`, animationDelay: `${p.s}s` }} />
      ))}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(5,25,27,.7)_100%)]" />
    </div>
  );
}
