import type { Metadata } from 'next';
import { StoreProvider } from '@/lib/store';
import { AppShell } from '@/components/AppShell';
import './globals.css';

export const metadata: Metadata = {
  title: 'Workout Planner — Choose a plan, log every set, plan meals, see progress',
  description:
    'A web app for choosing a training plan, logging every set, planning meals and seeing progress over time. Public demo included — no sign-in required.',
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
