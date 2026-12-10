'use client';

import Link from 'next/link';
import type { DaySchedule } from '@/lib/domain';
import { WEEKDAYS } from '@/lib/types';

/**
 * Week strip showing the member's own on/off days.
 * Training days show the session label (P/P/L…), rest days read "Planned rest".
 */
export function WeekStrip({
  schedule,
  today,
  baseHref = '/today',
}: {
  schedule: DaySchedule[];
  today: string;
  baseHref?: string;
}) {
  return (
    <div className="grid grid-cols-7 gap-1" role="list" aria-label="This week's schedule">
      {schedule.map((d) => {
        const wd = WEEKDAYS.find((w) => w.iso === d.isoDay);
        const isToday = d.date === today;
        const label =
          d.type === 'training'
            ? d.sessionLabel ?? 'Train'
            : d.type === 'rest'
              ? 'Planned rest'
              : d.type === 'recovery'
                ? 'Recovery'
                : 'Off';
        const short = d.type === 'training' ? (d.sessionLabel?.split(' ')[0]?.[0] ?? 'T') : d.type === 'rest' ? 'R' : d.type === 'recovery' ? 'A' : '–';
        return (
          <Link
            key={d.date}
            href={`${baseHref}?date=${d.date}`}
            role="listitem"
            aria-label={`${wd?.long} ${d.date}: ${label}${isToday ? ' (today)' : ''}${d.skipped ? ', skipped' : ''}${d.paused ? ', paused' : ''}`}
            className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border px-1 py-2 text-center ${
              isToday ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white text-[#172B29]'
            }`}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wide opacity-70">{wd?.short}</span>
            <span className="text-lg leading-none font-bold" aria-hidden="true">
              {short}
            </span>
            <span className="mt-0.5 max-w-full truncate text-[10px] leading-tight opacity-80">{label}</span>
          </Link>
        );
      })}
    </div>
  );
}
