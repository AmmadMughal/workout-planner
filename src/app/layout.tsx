import type { Metadata, Viewport } from 'next';
import { StoreProvider } from '@/lib/store';
import { AppShell } from '@/components/AppShell';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://workout-planner-orpin-psi.vercel.app'),
  applicationName: 'Workout Planner',
  title: {
    default: 'Workout Planner — Choose a plan, log every set, plan meals, see progress',
    template: '%s · Workout Planner',
  },
  description:
    'Choose a training plan for the days you have, log every set, plan meals and see your progress. No account: your plans and logs stay in your browser.',
  openGraph: {
    type: 'website',
    siteName: 'Workout Planner',
    title: 'Workout Planner — gym or home, your plan, your pace',
    description:
      'Training plans, a set logger, meal planning and progress, with rest days counted as rest. No account; your data stays on your device.',
    url: '/',
    images: [
      {
        url: '/hero.jpg',
        width: 1125,
        height: 750,
        alt: 'Athlete in a deep barbell squat in a dark gym',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Workout Planner — gym or home, your plan, your pace',
    description:
      'Training plans, a set logger, meal planning and progress. No account; your data stays on your device.',
    images: ['/hero.jpg'],
  },
};
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#133632' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
