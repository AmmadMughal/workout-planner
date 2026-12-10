'use client';

import type { TrainingMode } from '@/lib/types';

/**
 * Gym / Home mode switch — one shared control used on onboarding, Today,
 * Plans, the library and the plan builder, so the mode is always the same
 * toggle in the same place.
 */
export function ModeToggle({
  value,
  onChange,
  label = 'Where do you train?',
}: {
  value: TrainingMode;
  onChange: (mode: TrainingMode) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold">{label}</span>
      <span role="group" aria-label="Training location" className="inline-flex rounded-full border border-[#CBDAD2] bg-white p-1">
        {(['gym', 'home'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={value === m}
            onClick={() => onChange(m)}
            className={`min-h-[44px] min-w-[88px] rounded-full px-4 text-sm font-bold transition-colors ${
              value === m ? 'bg-[#133632] text-white' : 'text-[#172B29]/70 hover:text-[#172B29]'
            }`}
          >
            {m === 'gym' ? '🏋️ Gym' : '🏠 Home'}
          </button>
        ))}
      </span>
      <span className="text-[13px] text-[#172B29]/60">
        {value === 'gym' ? 'Full gym kit — barbells, cables, machines.' : 'Dumbbells, bands and bodyweight only.'}
      </span>
    </div>
  );
}
