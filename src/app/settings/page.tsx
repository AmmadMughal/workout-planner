'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { BtnLink, Card, Field, PageTitle, inputCls } from '@/components/ui';
import { BMI_DISCLAIMER, computeBMI, bmiCategory } from '@/lib/domain';

export default function SettingsPage() {
  const { state, update, persistence } = useStore();
  const p = state.profile;
  const ob = state.onboarding;
  const [changed, setChanged] = useState(false);

  const setProfile = (patch: Partial<typeof p>) => {
    update((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
    setChanged(true);
  };
  const setOnboarding = (patch: Partial<typeof ob>) => {
    update((prev) => ({ ...prev, onboarding: { ...prev.onboarding, ...patch } }));
    setChanged(true);
  };

  const bmi = computeBMI(ob.weightKg ?? 0, ob.heightCm ?? 0);
  const bmiRaw = ob.weightKg && ob.heightCm ? ob.weightKg / Math.pow(ob.heightCm / 100, 2) : null;
  const category = bmiRaw !== null ? bmiCategory(bmiRaw, p.ageBand === '20+' ? 25 : p.ageBand === '18-19' ? 19 : null) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Settings" sub="Week start, display and measurements. Changes are written to this browser as you make them." />
      {changed && persistence === 'saved' && (
        <p role="status" className="mb-3 rounded-xl bg-[#C9F477]/60 p-3 text-sm font-semibold">Saved in this browser.</p>
      )}
      {changed && persistence === 'unavailable' && (
        <p role="alert" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          Not saved — this browser refused the write. Export your data before closing the tab.
        </p>
      )}

      <Card className="mb-4 space-y-4">
        <h2 className="text-lg font-bold">Display</h2>
        <p className="rounded-xl bg-[#e6efe9] p-3 text-sm">
          Loads and weigh-ins are entered in <strong>kilograms (kg)</strong> everywhere in the app,
          and height below is in centimetres — there is no pounds or feet-and-inches display yet, so
          nothing is silently converted. Dates follow this device&apos;s own timezone.
        </p>
        <Field label="Week starts on">
          <select value={p.weekStart} onChange={(e) => setProfile({ weekStart: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7 })} className={inputCls}>
            {(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const).map((d, i) => (
              <option key={d} value={i + 1}>{d}</option>
            ))}
          </select>
        </Field>
        <Field label="Theme">
          <div role="group" aria-label="Theme" className="flex gap-2">
            {(['light', 'dark'] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={p.theme === t}
                onClick={() => setProfile({ theme: t })}
                className={`min-h-[44px] flex-1 rounded-xl border px-3 font-semibold capitalize transition-all duration-150 ${
                  p.theme === t
                    ? 'border-[#133632] bg-[#133632] text-white'
                    : 'border-[#CBDAD2] bg-white text-[#172B29] hover:bg-[#e6efe9]'
                }`}
              >
                {t === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
        </Field>
        <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
          <input type="checkbox" checked={p.hideCalories} onChange={(e) => setProfile({ hideCalories: e.target.checked })} className="mt-1 h-5 w-5 accent-[#133632]" />
          <span>
            <span className="font-semibold">Hide calories and macros</span>
            <span className="block text-sm text-[#172B29]/60">Plan and track by meal alone. Meal totals, daily goals and recipe nutrition are hidden; numbers you choose to type into a custom meal are still stored.</span>
          </span>
        </label>
      </Card>

      <Card className="mb-4 space-y-4">
        <h2 className="text-lg font-bold">Measurements</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Height (cm)">
            <input type="number" min={100} max={250} value={ob.heightCm ?? ''} onChange={(e) => setOnboarding({ heightCm: e.target.value ? Number(e.target.value) : null })} className={inputCls} />
          </Field>
          <Field label="Weight (kg)">
            <input type="number" min={20} max={400} step={0.1} value={ob.weightKg ?? ''} onChange={(e) => setOnboarding({ weightKg: e.target.value ? Number(e.target.value) : null })} className={inputCls} />
          </Field>
        </div>
        {bmi !== null && (
          <div className="rounded-xl bg-[#e6efe9] p-4">
            <p className="text-lg">BMI <strong className="tabular-nums">{bmi.toFixed(1)}</strong>{category ? <> · <strong>{category}</strong></> : null}</p>
            <p className="mt-1 text-sm text-[#172B29]/70">{BMI_DISCLAIMER}</p>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Profile &amp; privacy</h2>
        <p className="mt-1 text-sm text-[#172B29]/70">
          {state.accountId === 'demo'
            ? 'You are looking at the sample data, not a profile of your own.'
            : <>Profile on this device: <strong>{p.email ?? 'unnamed profile'}</strong>. No password and no cloud account.</>}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <BtnLink href="/settings/privacy">Export &amp; delete data</BtnLink>
          <BtnLink href="/privacy" variant="secondary">Privacy notice</BtnLink>
          <BtnLink href="/terms" variant="secondary">Terms</BtnLink>
        </div>
      </Card>
    </div>
  );
}
