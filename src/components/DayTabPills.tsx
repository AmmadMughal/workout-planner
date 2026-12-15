'use client';

import Link from 'next/link';
import { useStore, activePlan } from '@/lib/store';
import { addDaysISO, deriveWeekSchedule, todayISO, weekStartISO } from '@/lib/domain';
import { WEEKDAYS } from '@/lib/types';

/**
 * Sticky day-tab pill navigation, Saturday-first:
 * SAT SUN MON TUE WED THU FRI. Each pill links to that day on Today and shows
 * the session label or "Rest". The active pill is the day being viewed.
 */
export function DayTabPills({ viewDate }: { viewDate?: string }) {
  const { state } = useStore();
  const today = todayISO();
  const current = viewDate ?? today;
  const plan = activePlan(state);
  const weekStart = weekStartISO(current, state.profile.weekStart);
  const schedule = plan
    ? deriveWeekSchedule(plan, weekStart, { overrides: state.overrides, skips: state.skips, pauses: state.pauses })
    : [];

  // Saturday-first order: Sat, Sun, Mon, Tue, Wed, Thu, Fri.
  const ordered = [...schedule].sort((a, b) => {
    const rank = (iso: number) => (iso + 1) % 7; // Sat(6)->0, Sun(7)->1, Mon(1)->2 ...
    return rank(a.isoDay) - rank(b.isoDay);
  });

  if (!plan || ordered.length === 0) return null;

  return (
    <nav aria-label="Days of the week" className="sticky top-0 z-30 -mx-4 mb-4 bg-[#F7FAF7]/95 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 [.theme-dark_&]:bg-[#0a0a0a]/95">
      {/* 7 days + Visuals = 8 cells: 4x2 on phones, one row from sm up.
          A grid, never a horizontal scroller. */}
      <ul className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {ordered.map((d) => {
          const active = d.date === current;
          const isToday = d.date === today;
          const wd = WEEKDAYS.find((w) => w.iso === d.isoDay);
          const full = d.type === 'rest' ? 'Rest' : d.sessionLabel ?? d.type;
          // "Push B — Chest / Shoulders" reads as "Push B" in a pill; the
          // full label stays in the accessible name and on the day itself.
          const shortLabel = full.split(' — ')[0];
          return (
            <li key={d.date} className="min-w-0">
              <Link
                href={`/today?date=${d.date}`}
                aria-current={active ? 'date' : undefined}
                aria-label={`${wd?.long ?? ''} ${d.date}: ${full}${isToday ? ' (today)' : ''}`}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-2xl border px-1 py-1.5 text-center transition-all duration-150 ${
                  active
                    ? 'border-[#133632] bg-[#133632] text-white shadow-md'
                    : 'border-[#CBDAD2] bg-white text-[#172B29] hover:border-[#133632] hover:bg-[#e6efe9]'
                }`}
              >
                <span className="text-[11px] font-bold uppercase tracking-wide">
                  {wd?.short}
                  {isToday ? ' ·' : ''}
                </span>
                <span className="max-w-full text-xs font-semibold leading-tight">{shortLabel}</span>
              </Link>
            </li>
          );
        })}
        <li className="min-w-0">
          <Link
            href="/visuals"
            className="flex min-h-[52px] items-center justify-center rounded-2xl border border-[#CBDAD2] bg-white px-1 py-1.5 text-center text-xs font-bold leading-tight text-[#133632] hover:border-[#133632] hover:bg-[#e6efe9]"
          >
            Visuals
          </Link>
        </li>
      </ul>
    </nav>
  );
}

export function weekDatesAround(date: string): string[] {
  const out: string[] = [];
  for (let i = -3; i <= 3; i++) out.push(addDaysISO(date, i));
  return out;
}
