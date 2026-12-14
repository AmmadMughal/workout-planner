'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useStore } from '@/lib/store';
import { Btn, Card, Field, PageTitle, inputCls } from '@/components/ui';
import { BMI_DISCLAIMER, computeBMI, bmiCategory } from '@/lib/domain';

export default function SettingsPage() {
  const { state, update } = useStore();
  const p = state.profile;
  const ob = state.onboarding;
  const [saved, setSaved] = useState(false);

  const setProfile = (patch: Partial<typeof p>) => {
    update((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };
  const setOnboarding = (patch: Partial<typeof ob>) => {
    update((prev) => ({ ...prev, onboarding: { ...prev.onboarding, ...patch } }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  const bmi = computeBMI(ob.weightKg ?? 0, ob.heightCm ?? 0);
  const bmiRaw = ob.weightKg && ob.heightCm ? ob.weightKg / Math.pow(ob.heightCm / 100, 2) : null;
  const category = bmiRaw !== null ? bmiCategory(bmiRaw, p.ageBand === '20+' ? 25 : p.ageBand === '18-19' ? 19 : null) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Settings" sub="Units, timezone, week start, reminders and display. Changes save automatically." />
      {saved && <p role="status" className="mb-3 rounded-xl bg-[#C9F477]/60 p-3 text-sm font-semibold">Saved.</p>}

      <Card className="mb-4 space-y-4">
        <h2 className="text-lg font-bold">Units &amp; display</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Mass unit">
            <select value={p.massUnit} onChange={(e) => setProfile({ massUnit: e.target.value as 'kg' | 'lb' })} className={inputCls}>
              <option value="kg">Kilograms (kg)</option>
              <option value="lb">Pounds (lb)</option>
            </select>
          </Field>
          <Field label="Length unit">
            <select value={p.lengthUnit} onChange={(e) => setProfile({ lengthUnit: e.target.value as 'cm' | 'ft-in' })} className={inputCls}>
              <option value="cm">Centimetres (cm)</option>
              <option value="ft-in">Feet + inches</option>
            </select>
          </Field>
          <Field label="Timezone">
            <input maxLength={64} value={p.timezone} onChange={(e) => setProfile({ timezone: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Week starts on">
            <select value={p.weekStart} onChange={(e) => setProfile({ weekStart: Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7 })} className={inputCls}>
              {(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const).map((d, i) => (
                <option key={d} value={i + 1}>{d}</option>
              ))}
            </select>
          </Field>
        </div>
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
          <p className="mt-1 text-sm text-[#172B29]/60">Dark is the near-black + green look from the reference plan.</p>
        </Field>
        <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
          <input type="checkbox" checked={p.hideCalories} onChange={(e) => setProfile({ hideCalories: e.target.checked })} className="mt-1 h-5 w-5 accent-[#133632]" />
          <span>
            <span className="font-semibold">Hide calories and macros</span>
            <span className="block text-sm text-[#172B29]/60">Plan and track by meal alone. Totals show as hidden everywhere.</span>
          </span>
        </label>
        <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
          <input type="checkbox" checked={p.browseOnly} onChange={(e) => setProfile({ browseOnly: e.target.checked })} className="mt-1 h-5 w-5 accent-[#133632]" />
          <span>
            <span className="font-semibold">Browse-only mode</span>
            <span className="block text-sm text-[#172B29]/60">Suppress suggested training and progression while you seek guidance. Your history stays available.</span>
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

      <Card className="mb-4 space-y-4">
        <h2 className="text-lg font-bold">Reminders</h2>
        <p className="text-sm text-[#172B29]/70">
          Reminders are in-app only in v1 and opt-in. Email reminders arrive after the beta gate.
        </p>
        <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
          <input type="checkbox" checked={p.remindersEnabled} onChange={(e) => setProfile({ remindersEnabled: e.target.checked })} className="mt-1 h-5 w-5 accent-[#133632]" />
          <span>
            <span className="font-semibold">Workout reminders</span>
            <span className="block text-sm text-[#172B29]/60">A reminder on training days, at the time below. Cancelled automatically if the day is done or moved.</span>
          </span>
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Reminder time">
            <input type="time" value={p.reminderTime} onChange={(e) => setProfile({ reminderTime: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Quiet hours start">
            <input type="time" value={p.quietStart} onChange={(e) => setProfile({ quietStart: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Quiet hours end">
            <input type="time" value={p.quietEnd} onChange={(e) => setProfile({ quietEnd: e.target.value })} className={inputCls} />
          </Field>
        </div>
        <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
          <input type="checkbox" checked={p.mealReminderEnabled} onChange={(e) => setProfile({ mealReminderEnabled: e.target.checked })} className="mt-1 h-5 w-5 accent-[#133632]" />
          <span>
            <span className="font-semibold">Meal reminders</span>
            <span className="block text-sm text-[#172B29]/60">A gentle reminder at planned meal times.</span>
          </span>
        </label>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Account &amp; privacy</h2>
        <p className="mt-1 text-sm text-[#172B29]/70">
          Signed in as <strong>{p.email ?? 'demo (no sign-in)'}</strong>. Account: <code>{state.accountId}</code>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link href="/settings/privacy"><Btn>Export &amp; delete data</Btn></Link>
          <Link href="/privacy"><Btn variant="secondary">Privacy notice</Btn></Link>
          <Link href="/terms"><Btn variant="secondary">Terms</Btn></Link>
        </div>
      </Card>
    </div>
  );
}
