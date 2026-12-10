'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AppState, OnboardingData, Profile, UserPlan, WorkoutSession } from '@/lib/types';
import { defaultWeekdayMap } from '@/lib/types';
import { addDaysISO, sessionsForDayCount, todayISO, uid } from '@/lib/domain';
import { getTemplate, TEMPLATES } from '@/data/templates';
import { getExercise } from '@/data/exercises';
import { getRecipe } from '@/data/recipes';

const STORAGE_PREFIX = 'wp:v1:';
const ACCOUNT_KEY = 'wp:account';

export function storageKey(accountId: string): string {
  return `${STORAGE_PREFIX}${accountId}`;
}

export function getCurrentAccountId(): string {
  if (typeof window === 'undefined') return 'demo';
  return window.localStorage.getItem(ACCOUNT_KEY) ?? 'demo';
}

export function setCurrentAccountId(id: string): void {
  window.localStorage.setItem(ACCOUNT_KEY, id);
}

function defaultProfile(email: string | null): Profile {
  return {
    email,
    displayName: email ? email.split('@')[0] : 'Demo member',
    ageBand: null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi',
    weekStart: 1,
    massUnit: 'kg',
    lengthUnit: 'cm',
    browseOnly: false,
    hideCalories: false,
    remindersEnabled: false,
    reminderTime: '07:00',
    mealReminderEnabled: false,
    quietStart: '22:00',
    quietEnd: '07:00',
    theme: 'dark',
    gymMode: 'gym',
  };
}

function defaultOnboarding(): OnboardingData {
  return {
    step: 1,
    goal: null,
    targetWeightKg: null,
    targetDate: null,
    personalNote: '',
    experience: null,
    gymMode: null,
    equipment: [],
    durationMin: 45,
    heightCm: null,
    weightKg: null,
    dietTags: [],
    allergens: [],
    mealCount: 3,
    nutritionTargets: { kcal: null, proteinG: null, carbG: null, fatG: null },
    chosenTemplateId: null,
    completed: false,
  };
}

export function createFreshState(accountId: string, email: string | null): AppState {
  return {
    accountId,
    profile: defaultProfile(email),
    onboarding: defaultOnboarding(),
    plans: [],
    activePlanId: null,
    overrides: {},
    skips: {},
    pauses: [],
    sessions: [],
    weightLog: [],
    mealPlan: {},
    foodLog: [],
    progressionDecisions: [],
    discomfortFlags: {},
    starterMealsSeeded: false,
    demoSeeded: false,
    createdAt: new Date().toISOString(),
  };
}

/** Build a UserPlan from a template and the member's chosen weekdays. */
export function planFromTemplate(templateId: string, weekdayMap: AppState['plans'][number]['weekdayMap']): UserPlan | null {
  const template = getTemplate(templateId);
  if (!template) return null;
  const n = (Object.values(weekdayMap) as string[]).filter((t) => t === 'training').length;
  const sessions = sessionsForDayCount(template, n);
  return {
    id: uid(),
    templateId: template.id,
    name: template.name,
    kind: 'template',
    weekdayMap: { ...weekdayMap },
    sessions: sessions.map((s) => ({ ...s, exercises: s.exercises.map((e) => ({ ...e })) })),
    createdAt: new Date().toISOString(),
    active: true,
    archivedAt: null,
    effectiveFrom: todayISO(),
  };
}

/**
 * Re-apply a weekday map to an existing plan (day toggled on/off mid-plan).
 * Adaptive templates re-slice their session list to the new training-day count;
 * non-adaptive templates keep their sessions and the fit check flags the gap.
 * Already started/completed sessions are never touched — they stay pinned.
 */
export function applyWeekdayMapToPlan(plan: UserPlan, weekdayMap: UserPlan['weekdayMap'], effectiveFrom: string): UserPlan {
  const template = plan.templateId ? getTemplate(plan.templateId) : undefined;
  let sessions = plan.sessions;
  if (template) {
    const n = (Object.values(weekdayMap) as string[]).filter((t) => t === 'training').length;
    const fitted = sessionsForDayCount(template, n);
    if (fitted.length > 0) {
      sessions = fitted.map((s) => {
        const existing = plan.sessions.find((p) => p.label === s.label);
        return existing ?? { ...s, exercises: s.exercises.map((e) => ({ ...e })) };
      });
    }
  }
  return { ...plan, weekdayMap: { ...weekdayMap }, sessions, effectiveFrom };
}

/* ------------------------------------------------------------ demo seed */

const DEMO_LUNCH = ['daal-and-rice', 'chicken-tikka-salad', 'lentil-soup', 'chana-chaat'];
const DEMO_DINNER = ['chicken-karahi', 'aloo-gobi', 'chapli-kebab', 'lentil-soup'];
const DEMO_BREAKFAST = ['masala-omelette-roti', 'yogurt-raita-cucumber', 'whole-wheat-roti'];

export function seedDemoState(accountId: string): AppState {
  const state = createFreshState(accountId, 'demo@workoutplanner.app');
  state.profile.displayName = 'Demo member';
  state.profile.ageBand = '20+';
  state.onboarding = {
    ...defaultOnboarding(),
    goal: 'Muscle gain',
    experience: 'Intermediate',
    gymMode: 'gym',
    equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bench', 'Pull-up bar'],
    durationMin: 60,
    heightCm: 175,
    weightKg: 70,
    dietTags: ['halal'],
    allergens: [],
    mealCount: 3,
    chosenTemplateId: 'ppl-6d',
    completed: true,
  };
  const weekdayMap = defaultWeekdayMap();
  const plan = planFromTemplate('ppl-6d', weekdayMap);
  if (plan) {
    state.plans = [plan];
    state.activePlanId = plan.id;
  }
  const today = todayISO();
  // Past 14 days of history: completed sessions on training days, one partial, one skipped.
  const trainingDays: number[] = [1, 2, 3, 4, 6, 7];
  const sessions: WorkoutSession[] = [];
  for (let back = 14; back >= 0; back--) {
    const date = addDaysISO(today, -back);
    const js = new Date(date + 'T12:00:00').getDay();
    const iso = js === 0 ? 7 : js;
    if (!trainingDays.includes(iso)) continue;
    if (date === today) continue;
    const idx = trainingDays.indexOf(iso);
    const sessionDef = plan?.sessions[idx % (plan?.sessions.length ?? 1)];
    if (!sessionDef) continue;
    // One skipped day (7 days ago) and one partial (3 days ago) for realism.
    if (back === 7) {
      state.skips[date] = 'Travel';
      continue;
    }
    const partial = back === 3;
    const started = new Date(`${date}T09:00:00`).toISOString();
    const ended = new Date(`${date}T09:${partial ? '25' : '52'}:00`).toISOString();
    sessions.push({
      id: uid(),
      localDate: date,
      planDayId: sessionDef.id,
      planDayLabel: sessionDef.label,
      status: partial ? 'partial' : 'completed',
      startedAt: started,
      endedAt: ended,
      exercises: sessionDef.exercises.map((pe, ei) => {
        const exercise = getExercise(pe.exerciseSlug);
        const sets = [];
        const working = partial && ei >= 3 ? 1 : pe.workingSets;
        for (let s = 0; s < pe.warmupSets; s++) {
          sets.push({
            id: uid(),
            position: s + 1,
            kind: 'warmup' as const,
            side: 'both' as const,
            reps: Math.max(5, pe.repsMin - 2),
            loadKg: pe.loadKg ? Math.round(pe.loadKg * 0.6) : undefined,
            status: 'synced' as const,
            createdAt: started,
          });
        }
        for (let s = 0; s < working; s++) {
          // Dumbbell bench press: two top-of-range exposures to demo progression.
          const topReps = pe.exerciseSlug === 'dumbbell-bench-press' ? pe.repsMax : pe.repsMax - (s % 2);
          sets.push({
            id: uid(),
            position: pe.warmupSets + s + 1,
            kind: 'working' as const,
            side: 'both' as const,
            reps: topReps,
            loadKg: pe.loadKg,
            durationS: pe.durationSeconds,
            status: 'synced' as const,
            createdAt: started,
          });
        }
        return {
          id: uid(),
          exerciseSlug: pe.exerciseSlug,
          position: ei + 1,
          target: pe,
          state: 'finished' as const,
          sets,
        };
      }),
      version: 1,
    });
  }
  state.sessions = sessions;
  // Weight log: 12 entries over the last 30 days.
  const weights = [71.2, 71.0, 70.8, 70.9, 70.6, 70.4, 70.5, 70.2, 70.1, 70.0, 70.1, 70.0];
  weights.forEach((kg, i) => {
    state.weightLog.push({ date: addDaysISO(today, -(weights.length - 1 - i) * 2 - 4), kg });
  });
  // Starter meal week for the current week.
  const mealPlan: AppState['mealPlan'] = {};
  for (let i = 0; i < 7; i++) {
    const date = addDaysISO(today, i - 3);
    const b = getRecipe(DEMO_BREAKFAST[i % DEMO_BREAKFAST.length]);
    const l = getRecipe(DEMO_LUNCH[i % DEMO_LUNCH.length]);
    const d = getRecipe(DEMO_DINNER[i % DEMO_DINNER.length]);
    const mk = (r: NonNullable<ReturnType<typeof getRecipe>>, servings = 1) => ({
      id: uid(),
      recipeId: r.id,
      customLabel: null,
      grams: null,
      servings,
      nutrition: { ...r.perServing },
    });
    mealPlan[date] = {
      breakfast: b ? [mk(b)] : [],
      lunch: l ? [mk(l)] : [],
      dinner: d ? [mk(d)] : [],
      snack: [],
    };
  }
  state.mealPlan = mealPlan;
  state.starterMealsSeeded = true;
  state.demoSeeded = true;
  return state;
}

/* ------------------------------------------------------------ context */

interface StoreApi {
  state: AppState;
  loaded: boolean;
  update: (fn: (prev: AppState) => AppState) => void;
  setAccount: (accountId: string, email: string | null) => void;
  signOut: () => void;
  deleteAllData: () => void;
}

const StoreContext = createContext<StoreApi | null>(null);

function loadState(accountId: string): AppState {
  try {
    const raw = window.localStorage.getItem(storageKey(accountId));
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.accountId === accountId) return parsed;
    }
  } catch {
    // corrupted storage -> fresh state
  }
  if (accountId === 'demo') {
    const seeded = seedDemoState('demo');
    window.localStorage.setItem(storageKey('demo'), JSON.stringify(seeded));
    return seeded;
  }
  return createFreshState(accountId, null);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [accountId, setAccountId] = useState<string>(() =>
    typeof window === 'undefined' ? 'demo' : getCurrentAccountId(),
  );
  // State starts null on BOTH server and first client render so hydration
  // matches; the stored state is loaded in an effect after mount.
  const [state, setState] = useState<AppState | null>(null);

  useEffect(() => {
    // Hydration-safe: stored state loads only after mount so the first
    // client render matches SSR (state null). One extra render is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadState(getCurrentAccountId()));
  }, []);

  useEffect(() => {
    if (!state) return;
    try {
      window.localStorage.setItem(storageKey(state.accountId), JSON.stringify(state));
    } catch {
      // storage full / unavailable — state still works in memory
    }
  }, [state]);

  const api = useMemo<StoreApi>(() => {
    const update = (fn: (prev: AppState) => AppState) => {
      setState((prev) => (prev ? fn(prev) : prev));
    };
    return {
      state: state ?? createFreshState(accountId, null),
      loaded: state !== null,
      update,
      setAccount: (id: string, email: string | null) => {
        setCurrentAccountId(id);
        setAccountId(id);
        const loaded = loadState(id);
        if (email) loaded.profile.email = email;
        setState(loaded);
      },
      signOut: () => {
        setCurrentAccountId('demo');
        setAccountId('demo');
        setState(loadState('demo'));
      },
      deleteAllData: () => {
        try {
          window.localStorage.removeItem(storageKey(accountId));
        } catch {
          // ignore
        }
        setState(createFreshState(accountId, null));
      },
    };
  }, [state, accountId]);

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreApi {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function activePlan(state: AppState): UserPlan | null {
  return state.plans.find((p) => p.id === state.activePlanId && p.active) ?? null;
}

export { TEMPLATES };
