import type {
  AppState, DateOverride, FoodLogEntry, IsoDay, OnboardingData, PauseWindow,
  PlanDay, PlanDayExercise, PlannedMeal, Profile, ProgressionDecision, SkipReason,
  UserPlan, WeekdayMap, WeightEntry, WorkoutSession, WorkoutSet,
} from './types';
import { defaultWeekdayMap } from './types';

/**
 * Validation for everything that crosses a trust boundary in this local-only
 * app: localStorage (any script or person with the browser profile can edit
 * it), URL parameters, form values and file exports.
 *
 * Persisted state is rebuilt field by field from an explicit allowlist.
 * Unknown keys are never copied or spread, record keys must be real dates
 * (or catalogue-style slugs), and strings / arrays / numbers are bounded, so
 * `__proto__` keys, prototype pollution and absurd values cannot survive a
 * load. Bounds are deliberately generous and recovery is per-field/per-item:
 * valid v1 data round-trips unchanged, and one corrupt entry does not wipe
 * the rest of a member's history.
 */

export const STORAGE_PREFIX = 'wp:v1:';
export const ACCOUNT_KEY = 'wp:account';
export const LEGACY_TIMER_KEY = 'wp:rest-timer';
/** Refuse absurd blobs before JSON.parse; far above any real v1 state. */
export const MAX_STORED_CHARS = 10_000_000;

export function draftStorageKey(accountId: string, planId: string): string {
  return `wp:draft:${accountId}:${planId}`;
}
export function legacyDraftStorageKey(planId: string): string {
  return `wp:draft:${planId}`;
}
export function timerStorageKey(accountId: string): string {
  return `wp:rest-timer:${accountId}`;
}

/* -------------------------------------------------------------- primitives */

type Rec = Record<string, unknown>;
const isRecord = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

function str(v: unknown, max: number, fallback = ''): string {
  return typeof v === 'string' ? v.replace(CONTROL, '').slice(0, max) : fallback;
}
function nullableStr(v: unknown, max: number): string | null {
  return typeof v === 'string' ? str(v, max) : null;
}
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
function id(v: unknown, max = 200): string | null {
  return typeof v === 'string' && v.length <= max && ID_RE.test(v) && !DANGEROUS_KEYS.has(v) ? v : null;
}
function bool(v: unknown, fallback = false): boolean {
  return typeof v === 'boolean' ? v : fallback;
}
function num(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}
function nullableNum(v: unknown, min: number, max: number): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null;
}
function optionalNum(v: unknown, min: number, max: number): number | undefined {
  const n = nullableNum(v, min, max);
  return n === null ? undefined : n;
}
function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}
function nullableOneOf<T extends string>(v: unknown, allowed: readonly T[]): T | null {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}
function items<T>(v: unknown, max: number, clean: (item: unknown) => T | null): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const item of v.slice(0, max)) {
    const cleaned = clean(item);
    if (cleaned !== null) out.push(cleaned);
  }
  return out;
}
function uniqueById<T extends { id: string }>(list: T[]): T[] {
  const seen = new Set<string>();
  return list.filter((x) => (seen.has(x.id) ? false : (seen.add(x.id), true)));
}
function stringList(v: unknown, maxItems = 100, maxLen = 100): string[] {
  return [...new Set(items(v, maxItems, (x) => (typeof x === 'string' && x ? str(x, maxLen) : null)))];
}

/** A real calendar date in YYYY-MM-DD form (rejects 2026-02-31, __proto__, …). */
export function isValidISODate(v: unknown): v is string {
  if (typeof v !== 'string') return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (y < 1900 || y > 2200 || mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}
/** URL/query date: only a real calendar date, otherwise the caller's default. */
export function safeISODate(v: string | null | undefined, fallback: string): string {
  return isValidISODate(v) ? v : fallback;
}
function timestamp(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 40) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:?\d{2})?$/.test(v)) return null;
  const t = Date.parse(v);
  return Number.isFinite(t) && t >= Date.UTC(1900, 0, 1) && t <= Date.UTC(2200, 0, 1) ? v : null;
}
function timeOfDay(v: unknown, fallback: string): string {
  return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : fallback;
}
function timezone(v: unknown, fallback: string): string {
  if (typeof v !== 'string' || !v || v.length > 64) return fallback;
  try {
    new Intl.DateTimeFormat('en', { timeZone: v });
    return v;
  } catch {
    return fallback;
  }
}
function dateRecord<T>(v: unknown, max: number, clean: (value: unknown) => T | null): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isRecord(v)) return out;
  for (const [key, value] of Object.entries(v).slice(0, max)) {
    if (!isValidISODate(key)) continue;
    const cleaned = clean(value);
    if (cleaned !== null) out[key] = cleaned;
  }
  return out;
}

/* ----------------------------------------------------------------- account */

/** Account ids this app has ever minted: `demo`, legacy `local-…`, `local2-…`. */
export function isValidAccountId(v: unknown): v is string {
  return typeof v === 'string' && v.length <= 512 && (v === 'demo' || /^local2?-[A-Za-z0-9_-]+$/.test(v));
}

export function isValidEmail(v: unknown): v is string {
  return (
    typeof v === 'string' && v.length >= 3 && v.length <= 254 &&
    !/[\u0000-\u001f\u007f]/.test(v) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
  );
}

/**
 * Injective account id for an email (UTF-8, base64url). The original scheme
 * replaced every non-alphanumeric with '-', so a+b@x.com and a-b@x.com
 * shared one local profile. This is an identifier, not a credential: there
 * is no password and no authentication in v1, and base64 is not encryption.
 */
export function accountIdForEmail(email: string): string {
  const bytes = new TextEncoder().encode(email);
  let binary = '';
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return `local2-${btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
}
export function legacyAccountIdForEmail(email: string): string {
  return `local-${email.replace(/[^a-z0-9]/g, '-')}`;
}

/* ------------------------------------------------------------- form values */

/** Finite number from a form field, clamped to range; null when blank/invalid. */
export function boundedFormNumber(v: string | number, min: number, max: number): number | null {
  if (typeof v === 'string' && !v.trim()) return null;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
}

/* ----------------------------------------------------------------- exports */

/** Generic dated filename: no account id (it encodes the email), no path. */
export function safeExportFilename(extension: 'json' | 'csv', dateISO?: string): string {
  const date = isValidISODate(dateISO) ? dateISO : new Date().toISOString().slice(0, 10);
  return `workout-planner-export-${date}.${extension}`;
}

/**
 * One CSV cell. Quotes per RFC 4180 and neutralises spreadsheet formula
 * injection: a text cell whose first non-space character is = + - @ (or a
 * leading tab/CR) is prefixed with an apostrophe so Excel/Sheets treat it as
 * text. Real numbers stay numeric, including negatives.
 */
export function csvCell(v: string | number | null | undefined): string {
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '""';
  let text = String(v ?? '').replace(CONTROL, '');
  if (/^\s*[=+\-@]/.test(text) || /^[\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
export function toCSV(rows: Record<string, string | number | null>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]).filter((h) => !DANGEROUS_KEYS.has(h));
  return [
    headers.map(csvCell).join(','),
    ...rows.map((r) => headers.map((h) => csvCell(r[h])).join(',')),
  ].join('\n');
}

/* ------------------------------------------------------------ state pieces */

const DAY_TYPES = ['training', 'rest', 'recovery', 'unscheduled'] as const;
const LOAD_BASES = ['per-hand', 'total', 'bodyweight', 'assistance'] as const;
const SKIP_REASONS: readonly SkipReason[] = ['Illness', 'Injury or pain', 'Travel', 'Work or family', 'Low energy', 'Gym closed', 'Other'];
export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

export function sanitizeWeekdayMap(v: unknown): WeekdayMap {
  const fallback = defaultWeekdayMap();
  const rec = isRecord(v) ? v : {};
  const out = {} as WeekdayMap;
  for (const day of [1, 2, 3, 4, 5, 6, 7] as IsoDay[]) {
    out[day] = oneOf(rec[String(day)], DAY_TYPES, fallback[day]);
  }
  return out;
}

function nutrition(v: unknown) {
  const r = isRecord(v) ? v : {};
  return {
    kcal: nullableNum(r.kcal, 0, 100_000),
    proteinG: nullableNum(r.proteinG, 0, 10_000),
    carbG: nullableNum(r.carbG, 0, 10_000),
    fatG: nullableNum(r.fatG, 0, 10_000),
  };
}

function planExercise(v: unknown): PlanDayExercise | null {
  if (!isRecord(v)) return null;
  const exId = id(v.id);
  const slug = id(v.exerciseSlug);
  if (!exId || !slug) return null;
  const repsMin = num(v.repsMin, 0, 1_000, 8);
  const out: PlanDayExercise = {
    id: exId,
    exerciseSlug: slug,
    warmupSets: num(v.warmupSets, 0, 50, 1),
    workingSets: num(v.workingSets, 0, 50, 3),
    repsMin,
    repsMax: Math.max(repsMin, num(v.repsMax, 0, 1_000, 12)),
    restSeconds: num(v.restSeconds, 0, 7_200, 90),
    required: bool(v.required, true),
  };
  const duration = optionalNum(v.durationSeconds, 0, 86_400);
  if (duration !== undefined) out.durationSeconds = duration;
  const load = optionalNum(v.loadKg, 0, 2_000);
  if (load !== undefined) out.loadKg = load;
  const basis = nullableOneOf(v.loadBasis, LOAD_BASES);
  if (basis) out.loadBasis = basis;
  const rir = optionalNum(v.rir, 0, 10);
  if (rir !== undefined) out.rir = rir;
  if (typeof v.note === 'string') out.note = str(v.note, 2_000);
  return out;
}

export function sanitizePlanDays(v: unknown): PlanDay[] {
  return uniqueById(items(v, 31, (x) => {
    if (!isRecord(x)) return null;
    const dayId = id(x.id);
    return dayId ? { id: dayId, label: str(x.label, 200, 'Session'), exercises: items(x.exercises, 100, planExercise) } : null;
  }));
}

function userPlan(v: unknown, fallbackCreatedAt: string): UserPlan | null {
  if (!isRecord(v)) return null;
  const planId = id(v.id);
  if (!planId) return null;
  return {
    id: planId,
    templateId: id(v.templateId),
    name: str(v.name, 300, 'My plan'),
    kind: oneOf(v.kind, ['template', 'custom'] as const, 'custom'),
    weekdayMap: sanitizeWeekdayMap(v.weekdayMap),
    sessions: sanitizePlanDays(v.sessions),
    createdAt: timestamp(v.createdAt) ?? fallbackCreatedAt,
    active: bool(v.active),
    archivedAt: timestamp(v.archivedAt),
    effectiveFrom: isValidISODate(v.effectiveFrom) ? v.effectiveFrom : fallbackCreatedAt.slice(0, 10),
  };
}

function workoutSet(v: unknown, fallbackCreatedAt: string): WorkoutSet | null {
  if (!isRecord(v)) return null;
  const setId = id(v.id);
  if (!setId) return null;
  const out: WorkoutSet = {
    id: setId,
    position: num(v.position, 0, 1_000, 1),
    kind: oneOf(v.kind, ['warmup', 'working'] as const, 'working'),
    side: oneOf(v.side, ['both', 'left', 'right'] as const, 'both'),
    status: oneOf(v.status, ['pending', 'synced'] as const, 'pending'),
    createdAt: timestamp(v.createdAt) ?? fallbackCreatedAt,
  };
  const opt = (key: 'reps' | 'loadKg' | 'assistanceKg' | 'durationS' | 'distanceM' | 'rir', max: number) => {
    const n = optionalNum(v[key], 0, max);
    if (n !== undefined) out[key] = n;
  };
  opt('reps', 10_000); opt('loadKg', 2_000); opt('assistanceKg', 2_000);
  opt('durationS', 86_400); opt('distanceM', 1_000_000); opt('rir', 10);
  if (typeof v.note === 'string') out.note = str(v.note, 2_000);
  return out;
}

function workoutSession(v: unknown, fallbackCreatedAt: string): WorkoutSession | null {
  if (!isRecord(v) || !isValidISODate(v.localDate)) return null;
  const sessionId = id(v.id);
  if (!sessionId) return null;
  const out: WorkoutSession = {
    id: sessionId,
    localDate: v.localDate,
    planDayId: id(v.planDayId),
    planDayLabel: str(v.planDayLabel, 200, 'Session'),
    status: oneOf(v.status, ['in_progress', 'completed', 'partial', 'abandoned'] as const, 'abandoned'),
    startedAt: timestamp(v.startedAt) ?? fallbackCreatedAt,
    endedAt: timestamp(v.endedAt),
    exercises: items(v.exercises, 100, (x) => {
      if (!isRecord(x)) return null;
      const exId = id(x.id);
      const slug = id(x.exerciseSlug);
      const target = planExercise(x.target);
      if (!exId || !slug || !target) return null;
      const exercise: WorkoutSession['exercises'][number] = {
        id: exId,
        exerciseSlug: slug,
        position: num(x.position, 0, 1_000, 1),
        target,
        state: oneOf(x.state, ['queued', 'active', 'finished', 'substituted', 'skipped'] as const, 'queued'),
        sets: items(x.sets, 100, (s) => workoutSet(s, fallbackCreatedAt)),
      };
      const sub = id(x.substitutedForSlug);
      if (sub) exercise.substitutedForSlug = sub;
      if (typeof x.discomfort === 'boolean') exercise.discomfort = x.discomfort;
      return exercise;
    }),
    version: num(v.version, 0, 1_000, 1),
  };
  if (typeof v.memberNote === 'string') out.memberNote = str(v.memberNote, 5_000);
  return out;
}

function plannedMeal(v: unknown): PlannedMeal | null {
  if (!isRecord(v)) return null;
  const mealId = id(v.id);
  if (!mealId) return null;
  return {
    id: mealId,
    recipeId: id(v.recipeId),
    customLabel: nullableStr(v.customLabel, 500),
    grams: nullableNum(v.grams, 0, 100_000),
    servings: num(v.servings, 0, 100, 1),
    nutrition: nutrition(v.nutrition),
  };
}

function profile(v: unknown, fallback: Profile): Profile {
  const r = isRecord(v) ? v : {};
  const weekStart = num(r.weekStart, 1, 7, fallback.weekStart);
  return {
    // Stored emails predate the 254-char form limit; keep any plausible one.
    email: typeof r.email === 'string' && r.email.length <= 512 && !/[\u0000-\u001f\u007f]/.test(r.email) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email) ? r.email : null,
    displayName: str(r.displayName, 200, fallback.displayName),
    ageBand: nullableOneOf(r.ageBand, ['18-19', '20+'] as const),
    timezone: timezone(r.timezone, fallback.timezone),
    weekStart: (Number.isInteger(weekStart) ? weekStart : fallback.weekStart) as IsoDay,
    massUnit: oneOf(r.massUnit, ['kg', 'lb'] as const, fallback.massUnit),
    lengthUnit: oneOf(r.lengthUnit, ['cm', 'ft-in'] as const, fallback.lengthUnit),
    browseOnly: bool(r.browseOnly, fallback.browseOnly),
    hideCalories: bool(r.hideCalories, fallback.hideCalories),
    remindersEnabled: bool(r.remindersEnabled, fallback.remindersEnabled),
    reminderTime: timeOfDay(r.reminderTime, fallback.reminderTime),
    mealReminderEnabled: bool(r.mealReminderEnabled, fallback.mealReminderEnabled),
    quietStart: timeOfDay(r.quietStart, fallback.quietStart),
    quietEnd: timeOfDay(r.quietEnd, fallback.quietEnd),
    theme: oneOf(r.theme, ['light', 'dark'] as const, fallback.theme),
    gymMode: oneOf(r.gymMode, ['gym', 'home'] as const, fallback.gymMode),
  };
}

function onboarding(v: unknown, fallback: OnboardingData): OnboardingData {
  const r = isRecord(v) ? v : {};
  return {
    step: num(r.step, 1, 6, fallback.step),
    goal: nullableStr(r.goal, 100),
    targetWeightKg: nullableNum(r.targetWeightKg, 20, 500),
    targetDate: isValidISODate(r.targetDate) ? r.targetDate : null,
    personalNote: str(r.personalNote, 5_000),
    experience: nullableOneOf(r.experience, ['Beginner', 'Intermediate', 'Advanced'] as const),
    gymMode: nullableOneOf(r.gymMode, ['gym', 'home'] as const),
    equipment: stringList(r.equipment),
    durationMin: num(r.durationMin, 5, 600, fallback.durationMin),
    heightCm: nullableNum(r.heightCm, 50, 300),
    weightKg: nullableNum(r.weightKg, 20, 500),
    dietTags: stringList(r.dietTags),
    allergens: stringList(r.allergens),
    mealCount: num(r.mealCount, 1, 10, fallback.mealCount),
    nutritionTargets: nutrition(r.nutritionTargets),
    chosenTemplateId: id(r.chosenTemplateId),
    completed: bool(r.completed),
  };
}

/**
 * Rebuild a persisted state for exactly `accountId`, or null when the blob
 * is not an object for that account (cross-account blobs are never adopted).
 * `fallback` supplies defaults for missing/corrupt scalar fields only.
 */
export function sanitizeAppState(v: unknown, accountId: string, fallback: AppState): AppState | null {
  if (!isRecord(v) || v.accountId !== accountId || !isValidAccountId(accountId)) return null;
  const createdAt = timestamp(v.createdAt) ?? fallback.createdAt;
  const plans = uniqueById(items(v.plans, 500, (p) => userPlan(p, createdAt)));
  const activePlanId = id(v.activePlanId);
  return {
    accountId,
    profile: profile(v.profile, fallback.profile),
    onboarding: onboarding(v.onboarding, fallback.onboarding),
    plans,
    activePlanId: activePlanId && plans.some((p) => p.id === activePlanId) ? activePlanId : null,
    overrides: dateRecord<DateOverride>(v.overrides, 10_000, (x) => {
      if (!isRecord(x) || !isValidISODate(x.sourceDate)) return null;
      return {
        movedLabel: nullableStr(x.movedLabel, 200),
        movedPlanDayId: id(x.movedPlanDayId),
        sourceDate: x.sourceDate,
        kind: oneOf(x.kind, ['move', 'swap'] as const, 'move'),
      };
    }),
    skips: dateRecord<SkipReason>(v.skips, 10_000, (x) => nullableOneOf(x, SKIP_REASONS)),
    pauses: uniqueById(items<PauseWindow>(v.pauses, 1_000, (x) => {
      if (!isRecord(x) || !isValidISODate(x.fromDate) || !isValidISODate(x.throughDate) || x.throughDate < x.fromDate) return null;
      const pauseId = id(x.id);
      return pauseId ? { id: pauseId, fromDate: x.fromDate, throughDate: x.throughDate } : null;
    })),
    sessions: uniqueById(items(v.sessions, 10_000, (s) => workoutSession(s, createdAt))),
    weightLog: items<WeightEntry>(v.weightLog, 10_000, (x) => {
      if (!isRecord(x) || !isValidISODate(x.date)) return null;
      const kg = nullableNum(x.kg, 20, 500);
      if (kg === null) return null;
      const entry: WeightEntry = { date: x.date, kg };
      if (typeof x.note === 'string') entry.note = str(x.note, 2_000);
      return entry;
    }),
    mealPlan: dateRecord(v.mealPlan, 10_000, (day) => {
      if (!isRecord(day)) return null;
      const out: Record<string, PlannedMeal[]> = {};
      for (const slot of MEAL_SLOTS) {
        if (Array.isArray(day[slot])) out[slot] = items(day[slot], 50, plannedMeal);
      }
      return out;
    }),
    foodLog: uniqueById(items<FoodLogEntry>(v.foodLog, 30_000, (x) => {
      if (!isRecord(x) || !isValidISODate(x.date)) return null;
      const entryId = id(x.id);
      if (!entryId) return null;
      return {
        id: entryId,
        date: x.date,
        slot: oneOf(x.slot, MEAL_SLOTS, 'snack'),
        sourcePlannedMealId: id(x.sourcePlannedMealId),
        label: str(x.label, 500, 'Custom meal'),
        recipeId: id(x.recipeId),
        grams: nullableNum(x.grams, 0, 100_000),
        servings: num(x.servings, 0, 100, 1),
        nutrition: nutrition(x.nutrition),
        loggedAt: timestamp(x.loggedAt) ?? createdAt,
      };
    })),
    progressionDecisions: uniqueById(items<ProgressionDecision>(v.progressionDecisions, 10_000, (x) => {
      if (!isRecord(x)) return null;
      const decisionId = id(x.id);
      const slug = id(x.exerciseSlug);
      if (!decisionId || !slug) return null;
      return {
        id: decisionId,
        exerciseSlug: slug,
        ruleVersion: str(x.ruleVersion, 50, 'v1'),
        priorValue: str(x.priorValue, 500),
        proposedValue: str(x.proposedValue, 500),
        status: oneOf(x.status, ['offered', 'accepted', 'kept', 'dismissed'] as const, 'dismissed'),
        decidedAt: timestamp(x.decidedAt),
        reason: str(x.reason, 2_000),
      };
    })),
    discomfortFlags: dateRecord(v.discomfortFlags, 10_000, (day) => {
      if (!isRecord(day)) return null;
      const out: Record<string, boolean> = {};
      for (const [slug, flagged] of Object.entries(day).slice(0, 500)) {
        if (id(slug) && typeof flagged === 'boolean') out[slug] = flagged;
      }
      return out;
    }),
    starterMealsSeeded: bool(v.starterMealsSeeded),
    demoSeeded: bool(v.demoSeeded),
    createdAt,
  };
}

/** Parse + sanitize a stored blob; null on corrupt JSON, oversize or mismatch. */
export function parseStoredState(raw: string | null, accountId: string, fallback: AppState): AppState | null {
  if (!raw || raw.length > MAX_STORED_CHARS) return null;
  try {
    return sanitizeAppState(JSON.parse(raw) as unknown, accountId, fallback);
  } catch {
    return null;
  }
}

export interface PlanDraft { weekdayMap: WeekdayMap; sessions: PlanDay[]; savedAt: string }
export function parseStoredDraft(raw: string | null): PlanDraft | null {
  if (!raw || raw.length > MAX_STORED_CHARS) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!isRecord(v) || !isRecord(v.weekdayMap) || !Array.isArray(v.sessions)) return null;
    const savedAt = timestamp(v.savedAt);
    return savedAt ? { weekdayMap: sanitizeWeekdayMap(v.weekdayMap), sessions: sanitizePlanDays(v.sessions), savedAt } : null;
  } catch {
    return null;
  }
}

export interface StoredTimer { deadline: number; remainingMs: number; paused: boolean }
/** A rest timer only: bounded remaining time, deadline at most a day out. */
export function parseStoredTimer(raw: string | null, now = Date.now()): StoredTimer | null {
  if (!raw || raw.length > 1_000) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!isRecord(v) || typeof v.paused !== 'boolean') return null;
    const remainingMs = nullableNum(v.remainingMs, 0, 86_400_000);
    const deadline = nullableNum(v.deadline, 0, now + 86_400_000);
    return remainingMs === null || deadline === null ? null : { deadline, remainingMs, paused: v.paused };
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------------- deletion */

export interface KeyValueStorage {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  removeItem(key: string): void;
}

/**
 * Remove every key this app stored for one account: its state, its scoped
 * drafts and timer, legacy unscoped drafts for its own plan ids, the legacy
 * global timer, and the current-account pointer when it points here (the
 * pointer itself identifies the profile). Other accounts are untouched.
 */
export function deleteAccountStorage(storage: KeyValueStorage, accountId: string, planIds: string[] = []): void {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key) keys.push(key);
  }
  const draftPrefix = `wp:draft:${accountId}:`;
  const exact = new Set([
    `${STORAGE_PREFIX}${accountId}`,
    timerStorageKey(accountId),
    LEGACY_TIMER_KEY,
    ...planIds.map(legacyDraftStorageKey),
  ]);
  for (const key of keys) {
    if (exact.has(key) || key.startsWith(draftPrefix)) storage.removeItem(key);
  }
  if (storage.getItem(ACCOUNT_KEY) === accountId) storage.removeItem(ACCOUNT_KEY);
}
