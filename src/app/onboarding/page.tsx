'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore, planFromTemplate } from '@/lib/store';
import { Btn, Card, Chip, Field, PageTitle, inputCls } from '@/components/ui';
import { DayTypePicker } from '@/components/DayTypePicker';
import { BMI_DISCLAIMER, bmiCategory, cmToFtIn, computeBMI, ftInToCm, kgToLb, lbToKg, templateFitMessage, templateFits } from '@/lib/domain';
import { templatesForMode } from '@/data/templates';
import type { WeekdayMap } from '@/lib/types';
import { defaultWeekdayMap, trainingDayCount } from '@/lib/types';
import { boundedFormNumber, isValidISODate } from '@/lib/security';

const GOALS = ['Strength', 'Muscle gain', 'Weight management', 'General fitness', 'Consistency'];
const EQUIPMENT = ['Bodyweight', 'Resistance band', 'Dumbbell', 'Kettlebell', 'Barbell', 'Cable', 'Machine', 'Pull-up bar', 'Bench'];
const ALLERGENS = ['peanut', 'tree-nut', 'gluten', 'dairy', 'egg', 'soy', 'sesame', 'fish', 'shellfish', 'mustard'];

export default function OnboardingPage() {
  const { state, update } = useStore();
  const router = useRouter();
  const ob = state.onboarding;

  const [step, setStep] = useState(ob.completed ? 6 : ob.step || 1);
  const [ageBand, setAgeBand] = useState<'18-19' | '20+' | null>(state.profile.ageBand);
  const [adult, setAdult] = useState(false);
  const [terms, setTerms] = useState(false);
  const [goal, setGoal] = useState<string | null>(ob.goal);
  const [targetWeight, setTargetWeight] = useState(ob.targetWeightKg ? String(ob.targetWeightKg) : '');
  const [targetDate, setTargetDate] = useState(ob.targetDate ?? '');
  const [note, setNote] = useState(ob.personalNote);
  const [experience, setExperience] = useState(ob.experience);
  const [gymMode, setGymMode] = useState(ob.gymMode);
  const [equipment, setEquipment] = useState<string[]>(ob.equipment);
  const [duration, setDuration] = useState(ob.durationMin);
  const [weekdayMap, setWeekdayMap] = useState<WeekdayMap>(
    state.plans.find((p) => p.active)?.weekdayMap ?? defaultWeekdayMap(),
  );
  const [massUnit, setMassUnit] = useState(state.profile.massUnit);
  const [lengthUnit, setLengthUnit] = useState(state.profile.lengthUnit);
  const [weightInput, setWeightInput] = useState(ob.weightKg ? String(Math.round(kgToLb(ob.weightKg))) : '');
  const [weightKg, setWeightKg] = useState<number | null>(ob.weightKg);
  const [heightCm, setHeightCm] = useState<number | null>(ob.heightCm);
  const [heightFt, setHeightFt] = useState(ob.heightCm ? String(cmToFtIn(ob.heightCm).feet) : '');
  const [heightIn, setHeightIn] = useState(ob.heightCm ? String(cmToFtIn(ob.heightCm).inches) : '');
  const [heightCmInput, setHeightCmInput] = useState(ob.heightCm ? String(ob.heightCm) : '');
  const [weekStart, setWeekStart] = useState(state.profile.weekStart);
  const [dietTags, setDietTags] = useState<string[]>(ob.dietTags);
  const [allergens, setAllergens] = useState<string[]>(ob.allergens);
  const mealCount = ob.mealCount;
  const [targets, setTargets] = useState(ob.nutritionTargets);
  const [chosenTemplate, setChosenTemplate] = useState<string | null>(ob.chosenTemplateId);
  const [browseOnly, setBrowseOnly] = useState(state.profile.browseOnly);

  const daysOn = trainingDayCount(weekdayMap);
  const bmi = computeBMI(weightKg ?? 0, heightCm ?? 0);
  const bmiRaw = weightKg && heightCm ? weightKg / Math.pow(heightCm / 100, 2) : null;
  const ageYears = ageBand === '20+' ? 25 : ageBand === '18-19' ? 19 : null;
  const category = bmiRaw !== null ? bmiCategory(bmiRaw, ageYears) : null;

  const fitted = useMemo(
    () =>
      templatesForMode(gymMode === 'home' ? 'home' : 'gym').map((t) => ({
        template: t,
        fits: templateFits(t, daysOn),
        message: templateFitMessage(t, daysOn),
        equipmentOk:
          gymMode === 'home'
            ? t.equipment.every((e) => e === 'Bodyweight' || equipment.includes(e))
            : true,
      })),
    [daysOn, gymMode, equipment],
  );
  const recommended = fitted.filter((f) => f.fits);

  const save = (patch: Partial<typeof ob>, profilePatch?: Partial<typeof state.profile>) => {
    update((prev) => ({
      ...prev,
      onboarding: { ...prev.onboarding, ...patch },
      profile: { ...prev.profile, ...(profilePatch ?? {}) },
    }));
  };

  const next = () => {
    save({ step: Math.min(6, step + 1) });
    setStep((s) => Math.min(6, s + 1));
    window.scrollTo({ top: 0 });
  };
  const back = () => {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0 });
  };

  const activate = () => {
    save(
      { step: 6, completed: true, chosenTemplateId: chosenTemplate },
      { browseOnly },
    );
    if (chosenTemplate) {
      const plan = planFromTemplate(chosenTemplate, weekdayMap);
      if (plan) {
        update((prev) => ({
          ...prev,
          plans: [...prev.plans.map((p) => ({ ...p, active: false })), plan],
          activePlanId: plan.id,
          onboarding: { ...prev.onboarding, completed: true, chosenTemplateId: chosenTemplate },
        }));
      }
    }
    router.push('/today');
  };

  const toggle = (list: string[], v: string, set: (l: string[]) => void) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Set up your plan" sub={`Step ${step} of 6 — you can change all of this later in Settings or Plan.`} />
      <div className="mb-4 flex gap-1" aria-label={`Progress: step ${step} of 6`}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <div key={n} className={`h-2 flex-1 rounded-full ${n <= step ? 'bg-[#133632]' : 'bg-[#CBDAD2]'}`} />
        ))}
      </div>

      {step === 1 && (
        <Card>
          <h2 className="text-xl font-bold">1 · Before you start</h2>
          <p className="mt-1 text-[#172B29]/70">
            Workout Planner is for adults 18+. There is no account to make: this profile lives in this browser, and you can look at the sample data first.
          </p>
          <div className="mt-4 space-y-3">
            <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
              <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 h-5 w-5 accent-[#133632]" />
              <span>
                <span className="font-semibold">I confirm I am 18 or older.</span>
                <span className="block text-sm text-[#172B29]/60">Setup is for adults only.</span>
              </span>
            </label>
            <Field label="Your age band (for BMI labels)">
              <div className="flex gap-2">
                {(['18-19', '20+'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setAgeBand(b)}
                    aria-pressed={ageBand === b}
                    className={`min-h-[44px] flex-1 rounded-xl border px-3 font-semibold ${ageBand === b ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}
                  >
                    {b === '18-19' ? '18–19' : '20 or older'}
                  </button>
                ))}
              </div>
            </Field>
            <label className="flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
              <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 h-5 w-5 accent-[#133632]" />
              <span>
                <span className="font-semibold">I have read the Terms and Privacy notice.</span>
                <span className="block text-sm text-[#172B29]/60">
                  <a href="/terms" className="underline">Terms</a> · <a href="/privacy" className="underline">Privacy</a>
                </span>
              </span>
            </label>
            {!adult && <p className="text-sm text-red-800">Confirm you are 18+ to continue with setup.</p>}
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            <Btn variant="ghost" onClick={() => router.push('/demo')}>View sample data first</Btn>
            <Btn
              disabled={!adult || !terms || !ageBand}
              onClick={() => {
                save({}, { ageBand });
                next();
              }}
            >
              Continue
            </Btn>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <h2 className="text-xl font-bold">2 · Your goal</h2>
          <p className="mt-1 text-[#172B29]/70">One primary goal, saved with your profile. It does not change which plans are offered — your training days and where you train decide that. The fields below are optional notes to yourself.</p>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Primary goal">
            {GOALS.map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={goal === g}
                onClick={() => setGoal(g)}
                className={`min-h-[44px] rounded-xl border px-3 font-semibold ${goal === g ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}
              >
                {g}
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Target weight (optional, kg)">
              <input type="number" min={30} max={300} value={targetWeight} onChange={(e) => setTargetWeight(e.target.value)} placeholder="e.g. 75" className={inputCls} />
            </Field>
            <Field label="Target date (optional)">
              <input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} className={inputCls} />
            </Field>
          </div>
          <Field label="A note to yourself (optional)">
            <input type="text" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Train consistently before work" className={inputCls} />
          </Field>
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            <Btn variant="secondary" onClick={back}>Back</Btn>
            <Btn
              disabled={!goal}
              onClick={() => {
                save({ goal, targetWeightKg: boundedFormNumber(targetWeight, 30, 300), targetDate: isValidISODate(targetDate) ? targetDate : null, personalNote: note.slice(0, 500) });
                next();
              }}
            >
              Continue
            </Btn>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <h2 className="text-xl font-bold">3 · Training</h2>
          <p className="mt-1 text-[#172B29]/70">
            Set each day yourself — Training, Rest, Active recovery or Unscheduled. Your days and
            where you train decide which templates fit; experience and session length are saved with
            your profile and do not change the plan yet.
          </p>
          <div className="mt-4 space-y-4">
            <Field label="Experience">
              <div className="flex gap-2">
                {(['Beginner', 'Intermediate', 'Advanced'] as const).map((e) => (
                  <button key={e} type="button" aria-pressed={experience === e} onClick={() => setExperience(e)} className={`min-h-[44px] min-w-0 flex-1 rounded-xl border px-2 text-sm font-semibold min-[400px]:px-3 min-[400px]:text-base ${experience === e ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}>
                    {e}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Where do you train?">
              <div className="flex gap-2">
                {(['gym', 'home'] as const).map((m) => (
                  <button key={m} type="button" aria-pressed={gymMode === m} onClick={() => setGymMode(m)} className={`min-h-[44px] flex-1 rounded-xl border px-3 font-semibold ${gymMode === m ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}>
                    {m === 'gym' ? 'Gym' : 'Home'}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Equipment you actually have" hint="Used to warn you when a home template needs something you don’t have. Gym templates are not filtered by it.">
              <div className="flex flex-wrap gap-2">
                {EQUIPMENT.map((e) => (
                  <button
                    key={e}
                    type="button"
                    aria-pressed={equipment.includes(e)}
                    onClick={() => toggle(equipment, e, setEquipment)}
                    className={`min-h-[44px] rounded-full border px-3 text-sm font-semibold ${equipment.includes(e) ? 'border-[#133632] bg-[#C9F477] text-[#133632]' : 'border-[#CBDAD2] bg-white'}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </Field>
            <Field label={`Session duration — about ${duration} minutes`}>
              <input type="range" min={20} max={120} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full accent-[#133632]" aria-valuetext={`${duration} minutes`} />
            </Field>
            <div>
              <p className="mb-2 text-sm font-semibold">Your week — {daysOn} training day{daysOn === 1 ? '' : 's'} on</p>
              <DayTypePicker value={weekdayMap} onChange={setWeekdayMap} />
            </div>
            {daysOn === 0 && (
              <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
                No training days are on. Turn at least one day to Training to use a template, or continue with a blank plan.
              </p>
            )}
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            <Btn variant="secondary" onClick={back}>Back</Btn>
            <Btn
              disabled={!experience || !gymMode}
              onClick={() => {
                if (!gymMode) return;
                save({ experience, gymMode, equipment, durationMin: duration }, { gymMode });
                next();
              }}
            >
              Continue
            </Btn>
          </div>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <h2 className="text-xl font-bold">4 · Measurements <span className="text-base font-normal text-[#172B29]/60">(optional)</span></h2>
          <p className="mt-1 text-[#172B29]/70">
            Height and weight stay optional and editable. BMI only shows when both are valid. You can
            enter them here in kg/cm or lb/ft+in, but training loads and weigh-ins in the app are
            always kilograms (kg).
          </p>
          <div className="mt-4 space-y-4">
            <div className="flex gap-2" role="group" aria-label="Units">
              <button type="button" aria-pressed={massUnit === 'kg'} onClick={() => setMassUnit('kg')} className={`min-h-[44px] flex-1 rounded-xl border font-semibold ${massUnit === 'kg' ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}>kg / cm</button>
              <button type="button" aria-pressed={massUnit === 'lb'} onClick={() => { setMassUnit('lb'); setLengthUnit('ft-in'); }} className={`min-h-[44px] flex-1 rounded-xl border font-semibold ${massUnit === 'lb' ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}>lb / ft+in</button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={`Weight (${massUnit})`}>
                <input
                  type="number"
                  min={20}
                  max={400}
                  value={massUnit === 'kg' ? (weightKg ?? '') : weightInput}
                  onChange={(e) => {
                    if (massUnit === 'kg') setWeightKg(e.target.value ? Number(e.target.value) : null);
                    else {
                      setWeightInput(e.target.value);
                      setWeightKg(e.target.value ? Math.round(lbToKg(Number(e.target.value)) * 10) / 10 : null);
                    }
                  }}
                  placeholder={massUnit === 'kg' ? '70' : '154'}
                  className={inputCls}
                />
              </Field>
              {massUnit === 'kg' ? (
                <Field label="Height (cm)">
                  <input type="number" min={100} max={250} value={heightCmInput} onChange={(e) => { setHeightCmInput(e.target.value); setHeightCm(e.target.value ? Number(e.target.value) : null); }} placeholder="175" className={inputCls} />
                </Field>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Height (ft)">
                    <input type="number" min={3} max={8} value={heightFt} onChange={(e) => { setHeightFt(e.target.value); setHeightCm(ftInToCm(Number(e.target.value || 0), Number(heightIn || 0))); }} className={inputCls} />
                  </Field>
                  <Field label="Height (in)">
                    <input type="number" min={0} max={11} value={heightIn} onChange={(e) => { setHeightIn(e.target.value); setHeightCm(ftInToCm(Number(heightFt || 0), Number(e.target.value || 0))); }} className={inputCls} />
                  </Field>
                </div>
              )}
            </div>
            {bmi !== null && (
              <div className="rounded-xl bg-[#e6efe9] p-4">
                <p className="text-lg">
                  BMI <strong className="tabular-nums">{bmi.toFixed(1)}</strong>
                  {category ? <> · <strong>{category}</strong></> : null}
                </p>
                {ageBand === '18-19' && <p className="text-sm text-[#172B29]/70">Adult category labels apply from age 20, so none is shown for 18–19.</p>}
                <p className="mt-1 text-sm text-[#172B29]/70">{BMI_DISCLAIMER}</p>
              </div>
            )}
            <div>
              <Field label="Week starts on" hint="Dates follow this device’s own timezone.">
                <select value={weekStart} onChange={(e) => setWeekStart(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7)} className={inputCls}>
                  {(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const).map((d, i) => (
                    <option key={d} value={i + 1}>{d}</option>
                  ))}
                </select>
              </Field>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            <Btn variant="secondary" onClick={back}>Back</Btn>
            <Btn
              onClick={() => {
                save(
                  { heightCm: heightCm === null ? null : boundedFormNumber(heightCm, 50, 300), weightKg: weightKg === null ? null : boundedFormNumber(weightKg, 20, 500) },
                  { massUnit, lengthUnit: massUnit === 'lb' ? 'ft-in' : 'cm', weekStart },
                );
                next();
              }}
            >
              Continue
            </Btn>
          </div>
        </Card>
      )}

      {step === 5 && (
        <Card>
          <h2 className="text-xl font-bold">5 · Food preferences <span className="text-base font-normal text-[#172B29]/60">(optional)</span></h2>
          <p className="mt-1 text-[#172B29]/70">Meal planning works without calorie, macro or weight tracking. Exclusions apply to suggestions and the starter week. Halal means the listed ingredients include no pork or alcohol; sourcing and certification are up to you.</p>
          <div className="mt-4 space-y-4">
            <Field label="Diet preferences">
              <div className="flex flex-wrap gap-2">
                {['halal', 'vegetarian', 'vegan', 'dairy-free', 'gluten-free'].map((t) => (
                  <button key={t} type="button" aria-pressed={dietTags.includes(t)} onClick={() => toggle(dietTags, t, setDietTags)} className={`min-h-[44px] rounded-full border px-3 text-sm font-semibold capitalize ${dietTags.includes(t) ? 'border-[#133632] bg-[#C9F477] text-[#133632]' : 'border-[#CBDAD2] bg-white'}`}>
                    {t}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Allergen exclusions" hint="Recipes containing these — or with incomplete allergen information — are left out of suggestions and the starter week. Always check packaging too.">
              <div className="flex flex-wrap gap-2">
                {ALLERGENS.map((a) => (
                  <button key={a} type="button" aria-pressed={allergens.includes(a)} onClick={() => toggle(allergens, a, setAllergens)} className={`min-h-[44px] rounded-full border px-3 text-sm font-semibold capitalize ${allergens.includes(a) ? 'border-red-800 bg-red-100 text-red-900' : 'border-[#CBDAD2] bg-white'}`}>
                    {a}
                  </button>
                ))}
              </div>
            </Field>
            <p className="text-sm text-[#172B29]/60">
              Meals always has breakfast, lunch, dinner and snack slots — use as many of them as you like.
            </p>
            <div>
              <p className="mb-1 text-sm font-semibold">Daily nutrition goals (optional, your own numbers)</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(['kcal', 'proteinG', 'carbG', 'fatG'] as const).map((k) => (
                  <Field key={k} label={k === 'kcal' ? 'Calories' : k === 'proteinG' ? 'Protein (g)' : k === 'carbG' ? 'Carbs (g)' : 'Fat (g)'}>
                    <input
                      type="number"
                      min={0}
                      max={k === 'kcal' ? 100000 : 10000}
                      value={targets[k] ?? ''}
                      onChange={(e) => setTargets({ ...targets, [k]: boundedFormNumber(e.target.value, 0, k === 'kcal' ? 100000 : 10000) })}
                      className={inputCls}
                    />
                  </Field>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-2">
            <Btn variant="secondary" onClick={back}>Back</Btn>
            <Btn
              onClick={() => {
                save({ dietTags, allergens, mealCount, nutritionTargets: targets });
                next();
              }}
            >
              Continue
            </Btn>
          </div>
        </Card>
      )}

      {step === 6 && (
        <div className="space-y-4">
          <Card>
            <h2 className="text-xl font-bold">6 · Preview &amp; activate</h2>
            <p className="mt-1 text-[#172B29]/70">
              {daysOn} training day{daysOn === 1 ? '' : 's'} on · Goal: {goal ?? '—'} · {experience ?? '—'} · {gymMode === 'gym' ? 'Gym' : 'Home'}
              {bmi !== null ? <> · BMI {bmi.toFixed(1)}</> : ''}
            </p>
            <label className="mt-4 flex min-h-[44px] items-start gap-3 rounded-xl border border-[#CBDAD2] p-3">
              <input
                type="checkbox"
                checked={browseOnly}
                onChange={(e) => {
                  setBrowseOnly(e.target.checked);
                  if (e.target.checked) setChosenTemplate(null);
                }}
                className="mt-1 h-5 w-5 accent-[#133632]"
              />
              <span>
                <span className="font-semibold">Continue without a plan</span>
                <span className="block text-sm text-[#172B29]/60">
                  Skip choosing a plan for now and use the library, meals and history. This does not
                  hide workout or progression suggestions elsewhere in the app, and you can add a plan
                  any time.
                </span>
              </span>
            </label>
          </Card>

          <h3 className="text-lg font-bold">Recommended for your days</h3>
          <p className="text-sm text-[#172B29]/70">
            Any starting loads in a template are examples in kilograms, not a prescription. Choose a
            load you can control for the rep range; your first logged session becomes your reference.
          </p>
          {recommended.length === 0 && (
            <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
              No template fits {daysOn} training day{daysOn === 1 ? '' : 's'}. Turn more days on, or start with a blank plan.
            </p>
          )}
          {fitted.map(({ template, fits, message, equipmentOk }) => (
            <Card key={template.id} className={chosenTemplate === template.id ? '!border-[#133632] ring-2 ring-[#133632]' : ''}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <h3 className="text-lg font-bold">{template.name}</h3>
                  <p className="text-sm text-[#172B29]/70">{template.description}</p>
                  <p className="mt-1 text-sm">
                    {template.minDays === template.maxDays ? `${template.minDays} days/week` : `${template.minDays}–${template.maxDays} days/week`} · ~{template.durationMin} min · {template.experience.join(', ')}
                  </p>
                  {!fits && message && <p className="mt-1 text-sm font-semibold text-amber-800">{message}</p>}
                  {fits && !equipmentOk && <p className="mt-1 text-sm font-semibold text-amber-800">Some equipment in this template is not in your list — you can swap exercises in the builder.</p>}
                </div>
                <div className="flex flex-wrap items-start gap-2 sm:flex-col sm:items-stretch">
                  {fits ? <Chip tone="good">Fits your days</Chip> : <Chip tone="warn">Needs more days</Chip>}
                  <Btn
                    variant={chosenTemplate === template.id ? 'primary' : 'secondary'}
                    disabled={!fits}
                    onClick={() => { setChosenTemplate(template.id); setBrowseOnly(false); }}
                    
                  >
                    {chosenTemplate === template.id ? 'Selected' : 'Choose'}
                  </Btn>
                </div>
              </div>
              {chosenTemplate === template.id && (
                <div className="mt-3 border-t border-[#CBDAD2] pt-3">
                  <p className="text-sm font-semibold">Your week with this plan:</p>
                  <ul className="mt-1 text-sm text-[#172B29]/80">
                    {template.sessions.slice(0, Math.min(daysOn, template.sessions.length)).map((s, i) => (
                      <li key={s.id}>
                        Day {i + 1}: <strong>{s.label}</strong> — {s.exercises.length} exercises
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          ))}

          <Card>
            <h3 className="text-lg font-bold">Or start blank</h3>
            <p className="text-sm text-[#172B29]/70">Build your own plan from the library, one day at a time.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn variant="secondary" onClick={() => { setChosenTemplate(null); router.push('/plans/new'); }}>
                Build a custom plan
              </Btn>
            </div>
          </Card>

          <div className="flex flex-wrap justify-between gap-2">
            <Btn variant="secondary" onClick={back}>Back</Btn>
            <Btn disabled={!chosenTemplate && !browseOnly} onClick={activate}>
              {chosenTemplate ? 'Activate plan' : 'Continue without a plan'}
            </Btn>
          </div>
          {!chosenTemplate && !browseOnly && (
            <p className="text-sm text-[#172B29]/60">Choose a plan above, or tick “Continue without a plan”.</p>
          )}
        </div>
      )}
    </div>
  );
}
