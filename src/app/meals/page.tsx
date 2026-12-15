'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useStore } from '@/lib/store';
import { Btn, BtnLink, Card, Chip, Field, PageTitle, inputCls } from '@/components/ui';
import { addDaysISO, formatDateLong, scaleRecipeNutrition, sumNutrition, todayISO, uid } from '@/lib/domain';
import { RECIPES, getRecipe, suggestableRecipes } from '@/data/recipes';
import type { FoodLogEntry, PlannedMeal } from '@/lib/types';
import { boundedFormNumber, safeISODate } from '@/lib/security';
import { buildStarterWeek, eligibleRecipes } from '@/lib/starterMeals';

const SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
type Slot = (typeof SLOTS)[number];

function MealsInner() {
  const { state, update } = useStore();
  const searchParams = useSearchParams();
  const today = todayISO();
  const date = safeISODate(searchParams.get('date'), today);
  const [tab, setTab] = useState<'plan' | 'logged'>('plan');
  const [slotToAdd, setSlotToAdd] = useState<Slot | null>(null);
  const [search, setSearch] = useState('');
  const [logTarget, setLogTarget] = useState<PlannedMeal | null>(null);
  const [logSlot, setLogSlot] = useState<Slot>('lunch');
  const [logServings, setLogServings] = useState(1);
  const [customLabel, setCustomLabel] = useState('');
  const [customKcal, setCustomKcal] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [notice, setNotice] = useState('');

  const planned = useMemo(() => state.mealPlan[date] ?? {}, [state.mealPlan, date]);
  const logged = state.foodLog.filter((e) => e.date === date);
  const hideCalories = state.profile.hideCalories;
  const allergens = state.onboarding.allergens;
  const dietTags = state.onboarding.dietTags;

  // Suggestions and the starter week draw on exactly the same filtered pool.
  const suggestions = useMemo(() => {
    const list = eligibleRecipes(allergens, dietTags);
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter((r) => (r.name + ' ' + r.description).toLowerCase().includes(q));
  }, [allergens, dietTags, search]);

  const excludedCount = RECIPES.length - suggestableRecipes(allergens).length;
  const starterWeek = useMemo(() => buildStarterWeek(allergens, dietTags), [allergens, dietTags]);

  const plannedTotals = useMemo(() => {
    const entries = SLOTS.flatMap((s) => (planned[s] ?? []).map((m) => m.nutrition));
    return sumNutrition(entries);
  }, [planned]);
  const eatenTotals = useMemo(() => sumNutrition(logged.map((e) => e.nutrition)), [logged]);
  const goals = state.onboarding.nutritionTargets;

  const addPlanned = (slot: Slot, recipeId: string) => {
    const r = getRecipe(recipeId);
    if (!r) return;
    const meal: PlannedMeal = { id: uid(), recipeId: r.id, customLabel: null, grams: null, servings: 1, nutrition: { ...r.perServing } };
    update((prev) => ({
      ...prev,
      mealPlan: { ...prev.mealPlan, [date]: { ...(prev.mealPlan[date] ?? {}), [slot]: [...((prev.mealPlan[date] ?? {})[slot] ?? []), meal] } },
    }));
    setSlotToAdd(null);
  };

  const addCustom = (slot: Slot) => {
    if (!customLabel.trim()) return;
    const meal: PlannedMeal = {
      id: uid(), recipeId: null, customLabel: customLabel.trim().slice(0, 500), grams: null, servings: 1,
      nutrition: { kcal: boundedFormNumber(customKcal, 0, 100000), proteinG: boundedFormNumber(customProtein, 0, 10000), carbG: null, fatG: null },
    };
    update((prev) => ({
      ...prev,
      mealPlan: { ...prev.mealPlan, [date]: { ...(prev.mealPlan[date] ?? {}), [slot]: [...((prev.mealPlan[date] ?? {})[slot] ?? []), meal] } },
    }));
    setCustomLabel('');
    setCustomKcal('');
    setCustomProtein('');
    setSlotToAdd(null);
  };

  const removePlanned = (slot: Slot, id: string) => {
    update((prev) => ({
      ...prev,
      mealPlan: { ...prev.mealPlan, [date]: { ...(prev.mealPlan[date] ?? {}), [slot]: ((prev.mealPlan[date] ?? {})[slot] ?? []).filter((m) => m.id !== id) } },
    }));
  };

  const logAsEaten = () => {
    if (!logTarget) return;
    const recipe = logTarget.recipeId ? getRecipe(logTarget.recipeId) : null;
    const servings = boundedFormNumber(logServings, 0.25, 100) ?? 1;
    const nutrition = recipe
      ? scaleRecipeNutrition(recipe.perServing, servings)
      : scaleRecipeNutrition(logTarget.nutrition, servings / (logTarget.servings || 1));
    const entry: FoodLogEntry = {
      id: uid(), date, slot: logSlot, sourcePlannedMealId: logTarget.id,
      label: logTarget.customLabel ?? recipe?.name ?? 'Custom meal',
      recipeId: logTarget.recipeId, grams: null, servings,
      nutrition, // snapshot preserved even if the recipe is edited later
      loggedAt: new Date().toISOString(),
    };
    update((prev) => ({ ...prev, foodLog: [...prev.foodLog, entry] }));
    setLogTarget(null);
  };

  const duplicateDay = (fromDate: string) => {
    const source = state.mealPlan[fromDate];
    if (!source || SLOTS.every((slot) => (source[slot] ?? []).length === 0)) {
      setNotice(`Nothing was planned on ${formatDateLong(fromDate)}, so there is nothing to copy.`);
      return;
    }
    const existing = state.mealPlan[date];
    if (
      existing &&
      SLOTS.some((slot) => (existing[slot] ?? []).length > 0) &&
      !window.confirm(`Replace the meals already planned for ${formatDateLong(date)}?`)
    ) {
      return;
    }
    update((prev) => ({
      ...prev,
      mealPlan: { ...prev.mealPlan, [date]: JSON.parse(JSON.stringify(source)) as typeof source },
    }));
    setNotice(`Copied the meals from ${formatDateLong(fromDate)}.`);
  };

  const seedStarterWeek = () => {
    // Only recipes that survive the allergen/diet filter are seeded; a slot
    // with no match stays empty, and days you already planned are untouched.
    const week = starterWeek;
    const openDays = week.days.filter((_, i) => !state.mealPlan[addDaysISO(today, i)]).length;
    update((prev) => {
      const mealPlan = { ...prev.mealPlan };
      week.days.forEach((recipes, i) => {
        const d = addDaysISO(today, i);
        if (mealPlan[d]) return;
        const day: Record<string, PlannedMeal[]> = {};
        SLOTS.forEach((slot) => {
          const r = recipes[slot];
          day[slot] = r ? [{ id: uid(), recipeId: r.id, customLabel: null, grams: null, servings: 1, nutrition: { ...r.perServing } }] : [];
        });
        mealPlan[d] = day;
      });
      return { ...prev, mealPlan, starterMealsSeeded: true };
    });
    setNotice(
      week.emptySlots.length > 0
        ? `Starter week added to ${openDays} day${openDays === 1 ? '' : 's'}, with ${week.emptySlots.join(', ')} left empty — no recipe matches your exclusions for ${week.emptySlots.length === 1 ? 'that slot' : 'those slots'}. Add those meals one day at a time.`
        : `Starter week added to ${openDays} day${openDays === 1 ? '' : 's'}. Change any item you like.`,
    );
  };

  const totalsLine = (label: string, t: ReturnType<typeof sumNutrition>) => (
    <p className="text-sm">
      <strong>{label}:</strong>{' '}
      {hideCalories ? (
        <span>Calories and macros hidden — turn them on in Settings.</span>
      ) : (
        <>
          {t.totals.kcal ?? '—'} kcal · {t.totals.proteinG ?? '—'} g protein · {t.totals.carbG ?? '—'} g carbs · {t.totals.fatG ?? '—'} g fat
          {t.knownCount < t.totalCount ? ` · ${t.totalCount - t.knownCount} item${t.totalCount - t.knownCount === 1 ? '' : 's'} with unknown values — totals are a known subtotal` : ''}
        </>
      )}
    </p>
  );

  return (
    <div>
      <PageTitle title="Meals" sub={formatDateLong(date)} />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <BtnLink href={`/meals?date=${addDaysISO(date, -1)}`} variant="secondary">← Previous day</BtnLink>
        <span className="order-first w-full text-center text-sm font-semibold min-[480px]:order-none min-[480px]:w-auto">{date === today ? 'Today' : formatDateLong(date)}</span>
        <BtnLink href={`/meals?date=${addDaysISO(date, 1)}`} variant="secondary">Next day →</BtnLink>
      </div>

      <div className="mb-4 flex gap-2" role="group" aria-label="Meal views">
        <button type="button" aria-pressed={tab === 'plan'} onClick={() => setTab('plan')} className={`min-h-[44px] flex-1 rounded-xl border px-3 font-semibold ${tab === 'plan' ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}>Plan</button>
        <button type="button" aria-pressed={tab === 'logged'} onClick={() => setTab('logged')} className={`min-h-[44px] flex-1 rounded-xl border px-3 font-semibold ${tab === 'logged' ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}>Logged ({logged.length})</button>
      </div>

      {notice && (
        <p role="status" className="mb-4 rounded-xl bg-[#e6efe9] p-3 text-sm font-semibold">{notice}</p>
      )}

      {!state.starterMealsSeeded && (
        <Card className="mb-4">
          <h2 className="text-lg font-bold">Start with a starter week?</h2>
          <p className="text-sm text-[#172B29]/70">
            Seven days of breakfast, lunch, dinner and a snack, including South Asian meals, drawn
            only from recipes that match your allergen exclusions and diet preferences. Days you
            have already planned are left alone, and you can change any item.
          </p>
          {starterWeek.filledSlots === 0 ? (
            <p className="mt-2 text-sm font-semibold text-amber-800">
              No recipes match your exclusions, so there is no starter week to load — add meals one
              day at a time, including your own.
            </p>
          ) : starterWeek.emptySlots.length > 0 ? (
            <p className="mt-2 text-sm font-semibold text-amber-800">
              Not enough recipes match your exclusions for a full starter week: {starterWeek.emptySlots.join(', ')}{' '}
              will be left empty rather than filled with something you excluded.
            </p>
          ) : null}
          {starterWeek.filledSlots > 0 && (
            <div className="mt-3">
              <Btn onClick={seedStarterWeek}>Load starter week</Btn>
            </div>
          )}
        </Card>
      )}

      {allergens.length > 0 && (
        <p className="mb-3 rounded-xl bg-[#e6efe9] p-3 text-sm">
          Allergen exclusions active: <strong>{allergens.join(', ')}</strong>. {excludedCount} recipe{excludedCount === 1 ? '' : 's'} hidden from suggestions and the starter week — including any with unknown allergen information. Always check packaging; brands and recipes change.
        </p>
      )}
      {dietTags.includes('halal') && (
        <p className="mb-3 text-sm text-[#172B29]/70">
          Halal here means the listed ingredients include no pork or alcohol. Sourcing and
          certification are up to you.
        </p>
      )}

      {tab === 'plan' && (
        <div className="space-y-4">
          {SLOTS.map((slot) => (
            <Card key={slot}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold capitalize">{slot}</h2>
                <Btn variant="secondary" onClick={() => setSlotToAdd(slotToAdd === slot ? null : slot)}>
                  {slotToAdd === slot ? 'Close' : 'Add a meal +'}
                </Btn>
              </div>
              {(planned[slot] ?? []).length === 0 && <p className="mt-2 text-sm text-[#172B29]/60">Nothing planned for {slot}.</p>}
              <ul className="mt-2 space-y-2">
                {(planned[slot] ?? []).map((m) => {
                  const r = m.recipeId ? getRecipe(m.recipeId) : null;
                  return (
                    <li key={m.id} className="flex flex-col gap-2 rounded-xl border border-[#CBDAD2] p-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        {r ? (
                          <Link href={`/meals/recipes/${r.id}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">{r.name}</Link>
                        ) : (
                          <span className="font-semibold">{m.customLabel}</span>
                        )}
                        <p className="text-sm text-[#172B29]/60">
                          {m.servings} serving{m.servings === 1 ? '' : 's'}
                          {!hideCalories && m.nutrition.kcal !== null ? ` · ${m.nutrition.kcal} kcal` : ''}
                          {r?.allergens.length ? ` · contains ${r.allergens.join(', ')}` : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Btn variant="secondary" onClick={() => { setLogTarget(m); setLogSlot(slot); setLogServings(m.servings); }}>
                          Log as eaten ›
                        </Btn>
                        <button type="button" aria-label="Remove planned meal" onClick={() => removePlanned(slot, m.id)} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-red-300 text-red-800">✕</button>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {slotToAdd === slot && (
                <div className="mt-3 border-t border-[#CBDAD2] pt-3">
                  <Field label="Search recipes that match your exclusions">
                    <input type="search" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. daal, karahi, salad…" className={inputCls} />
                  </Field>
                  <ul className="mt-2 max-h-72 space-y-1 overflow-x-hidden overflow-y-auto">
                    {suggestions.map((r) => (
                      <li key={r.id}>
                        <button type="button" onClick={() => addPlanned(slot, r.id)} className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg border border-[#CBDAD2] bg-white px-3 py-2 text-left text-sm font-semibold hover:bg-[#F7FAF7]">
                          <span className="min-w-0">{r.name}</span>
                          <span className="shrink-0 text-[#172B29]/60">{hideCalories ? r.prepMin + ' min' : `${r.perServing.kcal ?? '—'} kcal · ${r.prepMin} min`}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {suggestions.length === 0 && (
                    <p className="mt-2 text-sm text-[#172B29]/60">No recipes match — your allergen exclusions may be hiding them. You can still add a custom meal below.</p>
                  )}
                  <div className="mt-3">
                    <Field label="Or a custom meal">
                      <input maxLength={500} value={customLabel} onChange={(e) => setCustomLabel(e.target.value)} placeholder="e.g. Two eggs and toast" className={inputCls} />
                    </Field>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-sm font-semibold text-[#133632]">Optional calories and protein</summary>
                      <div className="grid gap-2 pb-1 sm:grid-cols-2">
                        <Field label="Calories (optional)">
                          <input type="number" min={0} max={100000} value={customKcal} onChange={(e) => setCustomKcal(e.target.value)} className={inputCls} />
                        </Field>
                        <Field label="Protein g (optional)">
                          <input type="number" min={0} max={10000} value={customProtein} onChange={(e) => setCustomProtein(e.target.value)} className={inputCls} />
                        </Field>
                      </div>
                    </details>
                  </div>
                  <Btn variant="secondary" className="mt-2" disabled={!customLabel.trim()} onClick={() => addCustom(slot)}>Add custom meal</Btn>
                </div>
              )}
            </Card>
          ))}

          <Card>
            <h2 className="text-lg font-bold">Day totals — planned</h2>
            {totalsLine('Planned', plannedTotals)}
            {!hideCalories && (goals.kcal ? <p className="mt-1 text-sm text-[#172B29]/60">Your daily goal: {goals.kcal} kcal{goals.proteinG ? ` · ${goals.proteinG} g protein` : ''}.</p> : <p className="mt-1 text-sm text-[#172B29]/60">No daily goals set. They are optional, and they are your own numbers — the app does not calculate them.</p>)}
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn variant="secondary" onClick={() => duplicateDay(addDaysISO(date, -1))}>Duplicate yesterday</Btn>
              <Btn variant="secondary" onClick={() => duplicateDay(addDaysISO(date, -7))}>Duplicate last week</Btn>
            </div>
          </Card>
        </div>
      )}

      {tab === 'logged' && (
        <div className="space-y-4">
          <Card>
            <h2 className="text-lg font-bold">What you actually ate — {formatDateLong(date)}</h2>
            {logged.length === 0 && <p className="mt-2 text-sm text-[#172B29]/60">Nothing logged yet. Use “Log as eaten” on a planned meal, or log directly from a recipe.</p>}
            <ul className="mt-2 space-y-2">
              {logged.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#CBDAD2] p-3 text-sm">
                  <div className="min-w-0">
                    <span className="font-semibold capitalize">{e.slot}: </span>
                    {e.recipeId ? <Link href={`/meals/recipes/${e.recipeId}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">{e.label}</Link> : <span className="font-semibold">{e.label}</span>}
                    <span className="text-[#172B29]/60"> · {e.servings} serving{e.servings === 1 ? '' : 's'}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove logged entry ${e.label}`}
                    onClick={() => update((prev) => ({ ...prev, foodLog: prev.foodLog.filter((x) => x.id !== e.id) }))}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-red-300 text-red-800"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <h2 className="text-lg font-bold">Planned vs eaten</h2>
            {totalsLine('Planned', plannedTotals)}
            {totalsLine('Eaten', eatenTotals)}
            {!hideCalories && goals.kcal && (
              <p className="mt-1 text-sm text-[#172B29]/60">
                Goal {goals.kcal} kcal — eaten {eatenTotals.totals.kcal ?? '—'} kcal.
              </p>
            )}
          </Card>
        </div>
      )}

      {logTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/40 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:items-center" role="dialog" aria-modal="true" aria-label="Log as eaten">
          <Card className="w-full max-w-md">
            <h2 className="text-lg font-bold">Log as eaten</h2>
            <p className="mt-1 text-sm text-[#172B29]/70">
              {logTarget.customLabel ?? getRecipe(logTarget.recipeId ?? '')?.name} — confirm the portion. This copies the
              planned item into your food log with a nutrition snapshot; editing the recipe later will not change it.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Field label="Meal slot">
                <select value={logSlot} onChange={(e) => setLogSlot(e.target.value as Slot)} className={inputCls}>
                  {SLOTS.map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
                </select>
              </Field>
              <Field label="Servings">
                <input type="number" min={0.25} max={100} step={0.25} value={logServings} onChange={(e) => setLogServings(Number(e.target.value))} className={inputCls} />
              </Field>
            </div>
            {!hideCalories && logTarget.recipeId && (
              <p className="mt-2 text-sm">
                {(() => {
                  const r = getRecipe(logTarget.recipeId);
                  if (!r) return null;
                  const n = scaleRecipeNutrition(r.perServing, logServings);
                  return `${n.kcal ?? '—'} kcal · ${n.proteinG ?? '—'} g protein · ${n.carbG ?? '—'} g carbs · ${n.fatG ?? '—'} g fat`;
                })()}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn onClick={logAsEaten}>Log it</Btn>
              <Btn variant="secondary" onClick={() => setLogTarget(null)}>Cancel</Btn>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function MealsPage() {
  return (
    <Suspense fallback={<p>Loading meals…</p>}>
      <MealsInner />
    </Suspense>
  );
}
