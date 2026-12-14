import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        petrol: { DEFAULT: '#0D5055', mid: '#206164', military: '#416F69', shadow: '#173B3D' },
        pearl: '#F5F7F4',
        silver: '#B9C5C2',
      },
      fontFamily: { sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'] },
      boxShadow: {
        glass: '0 10px 40px -10px rgba(0,0,0,.55), inset 0 1px 0 rgba(245,247,244,.10)',
        silver: '0 0 0 1px rgba(245,247,244,.35), 0 8px 30px -6px rgba(185,197,194,.35)',
      },
      keyframes: {
        drift: { '0%': { transform: 'translate3d(-6%,0,0)' }, '100%': { transform: 'translate3d(6%,0,0)' } },
        kenburns: { '0%': { transform: 'scale(1.04) translate3d(0,0,0)' }, '100%': { transform: 'scale(1.14) translate3d(-1.2%,-0.8%,0)' } },
        floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } },
        shine: { '0%': { transform: 'translateX(-120%)' }, '100%': { transform: 'translateX(220%)' } },
      },
      animation: {
        drift: 'drift 38s ease-in-out infinite alternate',
        'drift-slow': 'drift 62s ease-in-out infinite alternate-reverse',
        kenburns: 'kenburns 40s ease-in-out infinite alternate',
        floaty: 'floaty 6s ease-in-out infinite',
        shine: 'shine 3.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
export default config;
