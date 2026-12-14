import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PlatformProvider } from '@/components/PlatformProvider';

export const metadata: Metadata = {
  title: 'يا مال العز | قلوبنا معكم',
  description: 'منصة وطنية تفاعلية ضمن برنامج اعتزاز — معهد الرياض النموذجي المتوسط. شكرًا لمن يقف على الجبهات حاميًا لهذه البلاد.',
  icons: { icon: '/assets/cutouts/shield.png', apple: '/assets/cutouts/shield.png' },
  robots: { index: false, follow: false },
  openGraph: { title: 'يا مال العز | قلوبنا معكم', description: 'منصة وطنية تفاعلية ضمن برنامج اعتزاز', locale: 'ar_SA', type: 'website' },
};
export const viewport: Viewport = { themeColor: '#0D5055', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <PlatformProvider>{children}</PlatformProvider>
      </body>
    </html>
  );
}
