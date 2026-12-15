'use client';

import type { DayType, IsoDay, WeekdayMap } from '@/lib/types';
import { WEEKDAYS } from '@/lib/types';

const DAY_TYPE_LABELS: { type: DayType; label: string; hint: string }[] = [
  { type: 'training', label: 'Training', hint: 'A planned workout' },
  { type: 'rest', label: 'Rest', hint: 'Planned rest — no workout due' },
  { type: 'recovery', label: 'Active recovery', hint: 'Light movement, optional' },
  { type: 'unscheduled', label: 'Unscheduled', hint: 'Nothing planned this day' },
];

/**
 * Per-weekday toggles: every weekday (Mon–Sun) has its own Training / Rest /
 * Active recovery / Unscheduled setting. Used in onboarding and in Plan / Edit schedule.
 */
export function DayTypePicker({
  value,
  onChange,
  disabled,
}: {
  value: WeekdayMap;
  onChange: (next: WeekdayMap) => void;
  disabled?: boolean;
}) {
  const setDay = (iso: IsoDay, type: DayType) => {
    if (disabled) return;
    onChange({ ...value, [iso]: type });
  };

  return (
    <div className="space-y-2" role="group" aria-label="Choose which days are training days">
      {WEEKDAYS.map((d) => (
        <div
          key={d.iso}
          className="flex flex-col gap-2 rounded-xl border border-[#CBDAD2] bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="shrink-0 text-base font-semibold text-[#172B29] sm:w-24">{d.long}</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`${d.long} day type`}>
            {DAY_TYPE_LABELS.map((opt) => {
              const selected = value[d.iso] === opt.type;
              return (
                <button
                  key={opt.type}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={`${d.long}: ${opt.label}. ${opt.hint}`}
                  disabled={disabled}
                  onClick={() => setDay(d.iso, opt.type)}
                  className={`min-h-[44px] rounded-full border px-3 text-sm font-semibold ${
                    selected
                      ? 'border-[#133632] bg-[#133632] text-white'
                      : 'border-[#CBDAD2] bg-white text-[#172B29] hover:bg-[#F7FAF7]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-sm text-[#172B29]/60">
        Turn any day off (Rest) or back on (Training) whenever you need. Templates adapt to the
        days you have on, and future dates regenerate from tomorrow.
      </p>
    </div>
  );
}
