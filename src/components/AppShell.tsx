'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';

const NAV = [
  { href: '/today', label: 'Today', icon: '◉' },
  { href: '/plans', label: 'Plan', icon: '▦' },
  { href: '/meals', label: 'Meals', icon: '◐' },
  { href: '/progress', label: 'Progress', icon: '↗' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state, loaded, persistence, signOut } = useStore();
  const isPublic = pathname === '/' || pathname === '/demo' || pathname === '/privacy' || pathname === '/terms' || pathname === '/credits' || pathname === '/sign-in' || pathname === '/exercise-preview';
  const isDemo = state.accountId === 'demo';

  return (
    <div className={`min-h-screen bg-[#F7FAF7] text-[#172B29] ${state.profile.theme === 'dark' ? 'theme-dark' : ''}`}>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#133632] focus:px-4 focus:py-3 focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <div className="mx-auto flex min-h-screen max-w-6xl lg:gap-6">
        {/* Desktop left rail */}
        {!isPublic && (
          <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-1 border-r border-[#CBDAD2] py-6 pr-4 lg:flex">
            <Link href="/today" className="mb-4 flex items-center gap-2 px-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#133632] text-lg font-bold text-[#C9F477]" aria-hidden="true">
                W
              </span>
              <span className="text-lg font-bold">Workout Planner</span>
            </Link>
            {NAV.map((n) => {
              const active = pathname === n.href || pathname.startsWith(n.href + '/');
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-base font-semibold ${
                    active ? 'bg-[#133632] text-white' : 'text-[#172B29] hover:bg-[#e6efe9]'
                  }`}
                >
                  <span aria-hidden="true">{n.icon}</span> {n.label}
                </Link>
              );
            })}
            <Link
              href="/exercises"
              className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-base font-semibold text-[#172B29] hover:bg-[#e6efe9]"
            >
              <span aria-hidden="true">≡</span> Exercise library
            </Link>
            <Link
              href="/calendar"
              className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-base font-semibold text-[#172B29] hover:bg-[#e6efe9]"
            >
              <span aria-hidden="true">▤</span> Calendar
            </Link>
            <Link
              href="/settings"
              className="flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-base font-semibold text-[#172B29] hover:bg-[#e6efe9]"
            >
              <span aria-hidden="true">⚙</span> Settings
            </Link>
            <div className="mt-auto px-2 text-sm text-[#172B29]/60">
              {loaded && (
                <>
                  <p className="min-w-0 font-semibold text-[#172B29]">
                    {isDemo ? 'Sample data' : state.profile.email ?? 'Profile on this device'}
                  </p>
                  <p>{isDemo ? 'An example plan and sample logs — not a real person’s training.' : 'On this device only. No password, no cloud account.'}</p>
                  {isDemo ? (
                    <button
                      type="button"
                      onClick={() => router.push('/sign-in')}
                      className="mt-2 min-h-[44px] w-full rounded-xl border border-[#CBDAD2] bg-white px-3 font-semibold text-[#133632]"
                    >
                      Your profile
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        signOut();
                        router.push('/sign-in');
                      }}
                      className="mt-2 min-h-[44px] w-full rounded-xl border border-[#CBDAD2] bg-white px-3 font-semibold text-[#133632]"
                    >
                      Switch profile
                    </button>
                  )}
                </>
              )}
            </div>
          </aside>
        )}

        <main id="main-content" tabIndex={-1} className={`w-full min-w-0 flex-1 px-4 pb-28 pt-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:px-6 lg:pb-10 lg:pt-6 ${isPublic ? 'mx-auto max-w-5xl' : ''}`}>
          <div key={pathname} className="animate-fade-up">
          {!isPublic && (
            <header className="mb-4 flex items-center gap-x-1.5 lg:hidden">
              <Link href="/today" className="mr-auto flex min-h-[44px] min-w-0 items-center gap-1.5 min-[400px]:gap-2">
                <span className="flex h-8 w-8 shrink-0 min-[400px]:h-9 min-[400px]:w-9 items-center justify-center rounded-lg bg-[#133632] text-lg font-bold text-[#C9F477]" aria-hidden="true">
                  W
                </span>
                <span className="text-[15px] font-bold leading-tight min-[400px]:text-lg">Workout Planner</span>
              </Link>
              <Link
                href="/exercises"
                aria-label="Exercise library"
                className="flex min-h-[44px] shrink-0 items-center rounded-xl border border-[#CBDAD2] bg-white px-2.5 text-sm font-semibold text-[#133632] min-[400px]:px-3"
              >
                Library
              </Link>
              <Link
                href="/settings"
                aria-label="Settings"
                className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#CBDAD2] bg-white text-xl"
              >
                ⚙
              </Link>
            </header>
          )}
          {loaded && persistence === 'unavailable' && (
            <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
              This browser isn&apos;t storing changes (private browsing, or storage is full). What you
              enter works until you close the tab —{' '}
              <Link href="/settings/privacy" className="underline">export your data</Link> before then.
            </p>
          )}
          {loaded && isDemo && !isPublic && (
            <p className="mb-4 rounded-xl bg-[#e6efe9] p-3 text-sm">
              <strong>Sample data.</strong> This plan, its logged workouts and its weigh-ins are an
              example, not a real person&apos;s training.{' '}
              <Link href="/sign-in" className="font-semibold text-[#133632] underline">Start your own profile</Link>
            </p>
          )}
          {children}
          </div>
          <footer className="mt-10 border-t border-[#CBDAD2] pt-4 text-sm text-[#172B29]/60">
            <p className="font-bold text-[#172B29]">Workout Planner — train gym or home.</p>
            <p className="mt-1 flex flex-wrap gap-x-4 [&_a]:inline-flex [&_a]:min-h-[44px] [&_a]:items-center">
              <Link href="/exercises" className="underline">Exercise library</Link>
              <Link href="/plans" className="underline">Plans</Link>
              <Link href="/demo" className="underline">Sample data</Link>
              <Link href="/progress" className="underline">Progress</Link>
              <Link href="/privacy" className="underline">Privacy</Link>
              <Link href="/terms" className="underline">Terms</Link>
              <Link href="/credits" className="underline">Photo credits</Link>
            </p>
            <p className="mt-2">Your plans and logs stay on this device. General guidance, not medical advice — if a lift feels wrong, ask a trainer.</p>
          </footer>
        </main>
      </div>

      {/* Mobile bottom nav */}
      {!isPublic && (
        <nav
          aria-label="Primary"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#CBDAD2] bg-white pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:hidden"
        >
          <ul className="grid grid-cols-4 [&>*]:min-w-0">
            {NAV.map((n) => {
              const active = pathname === n.href || pathname.startsWith(n.href + '/');
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 text-[13px] font-semibold ${
                      active ? 'text-[#133632]' : 'text-[#172B29]/60'
                    }`}
                  >
                    <span className="text-xl leading-none" aria-hidden="true">
                      {n.icon}
                    </span>
                    {n.label}
                    {active && <span className="h-1 w-8 rounded-full bg-[#C9F477]" aria-hidden="true" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
