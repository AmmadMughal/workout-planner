'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { AppState, OnboardingData, Profile, UserPlan, WorkoutSession } from '@/lib/types';
import { defaultWeekdayMap } from '@/lib/types';
import { addDaysISO, sessionsForDayCount, todayISO, uid } from '@/lib/domain';
import { getTemplate, TEMPLATES } from '@/data/templates';
import { getExercise } from '@/data/exercises';
import { getRecipe } from '@/data/recipes';

import {
  ACCOUNT_KEY, STORAGE_PREFIX, accountIdForEmail, deleteAccountStorage,
  isValidAccountId, isValidEmail, legacyAccountIdForEmail, parseStoredState,
  sanitizeAppState,
} from '@/lib/security';

export function storageKey(accountId: string): string {
  return `${STORAGE_PREFIX}${accountId}`;
}

export function getCurrentAccountId(): string {
  if (typeof window === 'undefined') return 'demo';
  try {
    const stored = window.localStorage.getItem(ACCOUNT_KEY);
    // A tampered or legacy-unknown pointer never selects an arbitrary key.
    return isValidAccountId(stored) ? stored : 'demo';
  } catch {
    return 'demo';
  }
}

export function setCurrentAccountId(id: string): void {
  if (!isValidAccountId(id)) return;
  try {
    window.localStorage.setItem(ACCOUNT_KEY, id);
  } catch {
    // storage unavailable — the in-memory account still works
  }
}

/**
 * The local profile for an email. New profiles get a collision-free id; a
 * pre-existing legacy profile is kept only when its stored email matches
 * exactly, so a+b@x.com can no longer open a-b@x.com's data (and vice versa).
 * This is local profile selection, not authentication — there is no password.
 */
export function resolveAccountIdForEmail(email: string): string {
  const unique = accountIdForEmail(email);
  try {
    if (window.localStorage.getItem(storageKey(unique))) return unique;
    const legacy = legacyAccountIdForEmail(email);
    const stored = parseStoredState(
      window.localStorage.getItem(storageKey(legacy)), legacy, createFreshState(legacy, null),
    );
    if (stored && stored.profile.email === email) return legacy;
  } catch {
    // storage unavailable
  }
  return unique;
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

/** Whether the most recent write to this browser's storage actually landed. */
export type PersistenceStatus = 'idle' | 'saved' | 'unavailable';

interface StoreApi {
  state: AppState;
  loaded: boolean;
  persistence: PersistenceStatus;
  update: (fn: (prev: AppState) => AppState) => void;
  setAccount: (accountId: string, email: string | null) => void;
  signOut: () => void;
  deleteAllData: () => void;
}

const StoreContext = createContext<StoreApi | null>(null);

function loadState(accountId: string): AppState {
  const id = isValidAccountId(accountId) ? accountId : 'demo';
  try {
    // Never trust the blob: it is rebuilt from an allowlist (see security.ts).
    // Corrupt JSON, a mismatched account or an absurd blob recovers fresh;
    // individual corrupt entries are dropped without losing valid history.
    const stored = parseStoredState(
      window.localStorage.getItem(storageKey(id)), id, createFreshState(id, null),
    );
    if (stored) return stored;
  } catch {
    // storage unavailable -> fresh state below
  }
  if (id === 'demo') {
    const seeded = seedDemoState('demo');
    try {
      window.localStorage.setItem(storageKey('demo'), JSON.stringify(seeded));
    } catch {
      // storage unavailable — demo still works in memory
    }
    return seeded;
  }
  return createFreshState(id, null);
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [accountId, setAccountId] = useState<string>(() =>
    typeof window === 'undefined' ? 'demo' : getCurrentAccountId(),
  );
  // State starts null on BOTH server and first client render so hydration
  // matches; the stored state is loaded in an effect after mount.
  const [state, setState] = useState<AppState | null>(null);
  // The exact fresh state produced by a deletion: never written back, so
  // "delete all my data" really leaves no stored profile behind.
  const deletedState = useRef<AppState | null>(null);
  const [persistence, setPersistence] = useState<PersistenceStatus>('idle');

  useEffect(() => {
    // Hydration-safe: stored state loads only after mount so the first
    // client render matches SSR (state null). One extra render is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(loadState(getCurrentAccountId()));
  }, []);

  useEffect(() => {
    if (!state) return;
    // Report the real outcome of the write below, so no screen can claim
    // "Saved" for a write this browser refused (private mode, full storage).
    const report = (next: PersistenceStatus) =>
      setPersistence((prev) => (prev === next ? prev : next));
    if (state === deletedState.current) {
      report('idle');
      return;
    }
    try {
      // Persist the sanitized form too, so out-of-range form values or stray
      // keys never reach storage even if a component forgot to validate.
      const clean = sanitizeAppState(state, state.accountId, createFreshState(state.accountId, null));
      if (!clean) {
        report('unavailable');
        return;
      }
      window.localStorage.setItem(storageKey(clean.accountId), JSON.stringify(clean));
      window.localStorage.setItem(ACCOUNT_KEY, clean.accountId);
      report('saved');
    } catch {
      // Storage full / unavailable — state still works in memory, and the
      // shell says so instead of letting the user close the tab on it.
      report('unavailable');
    }
  }, [state]);

  const api = useMemo<StoreApi>(() => {
    const update = (fn: (prev: AppState) => AppState) => {
      // The previous write's outcome must not be shown for this change.
      setPersistence('idle');
      setState((prev) => (prev ? fn(prev) : prev));
    };
    return {
      state: state ?? createFreshState(accountId, null),
      loaded: state !== null,
      persistence,
      update,
      setAccount: (id: string, email: string | null) => {
        if (!isValidAccountId(id)) return;
        setCurrentAccountId(id);
        setAccountId(id);
        const loaded = loadState(id);
        if (email && isValidEmail(email)) loaded.profile.email = email;
        setState(loaded);
      },
      signOut: () => {
        setCurrentAccountId('demo');
        setAccountId('demo');
        setState(loadState('demo'));
      },
      deleteAllData: () => {
        try {
          // State, scoped drafts/timer, legacy keys and the account pointer.
          deleteAccountStorage(window.localStorage, accountId, (state?.plans ?? []).map((p) => p.id));
        } catch {
          // ignore
        }
        const fresh = createFreshState(accountId, null);
        deletedState.current = fresh;
        setState(fresh);
      },
    };
  }, [state, accountId, persistence]);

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
