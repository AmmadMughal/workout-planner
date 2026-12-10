import type {
  DayType,
  IsoDay,
  PlanTemplate,
  UserPlan,
  WeekdayMap,
  WorkoutSession,
  WorkoutSet,
} from './types';
import { trainingWeekdays } from './types';
import type { Exercise } from '@/data/exercises';

/* ------------------------------------------------------------------ dates */

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(now = new Date()): string {
  return toISODate(now);
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDaysISO(s: string, n: number): string {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
}

export function diffDaysISO(a: string, b: string): number {
  return Math.round((parseISODate(b).getTime() - parseISODate(a).getTime()) / 86400000);
}

/** ISO weekday 1 (Mon) … 7 (Sun) for a local date string. */
export function isoWeekday(s: string): IsoDay {
  const js = parseISODate(s).getDay(); // 0 Sun … 6 Sat
  return (js === 0 ? 7 : js) as IsoDay;
}

export function formatDateLong(s: string): string {
  return parseISODate(s).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function formatDateShort(s: string): string {
  return parseISODate(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

/* ------------------------------------------------------------------ units */

export const KG_PER_LB = 0.45359237;
export const CM_PER_INCH = 2.54;

export function lbToKg(lb: number): number {
  return lb * KG_PER_LB;
}
export function kgToLb(kg: number): number {
  return kg / KG_PER_LB;
}
export function ftInToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) * CM_PER_INCH;
}
export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalIn = cm / CM_PER_INCH;
  const feet = Math.floor(totalIn / 12);
  return { feet, inches: Math.round(totalIn - feet * 12) };
}

/* ------------------------------------------------------------------ BMI */

/** BMI = weight kg / (height m)^2, one decimal place. Returns null when inputs invalid. */
export function computeBMI(weightKg: number, heightCm: number): number | null {
  if (!weightKg || !heightCm || weightKg <= 0 || heightCm <= 0) return null;
  const m = heightCm / 100;
  const bmi = weightKg / (m * m);
  return Math.round(bmi * 10) / 10;
}

/**
 * CDC adult category labels, applied only for age 20+.
 * Uses the unrounded BMI for category boundaries.
 */
export function bmiCategory(bmiUnrounded: number, ageYears: number | null): string | null {
  if (ageYears === null || ageYears < 20) return null;
  if (bmiUnrounded < 18.5) return 'Underweight';
  if (bmiUnrounded < 25) return 'Healthy weight';
  if (bmiUnrounded < 30) return 'Overweight';
  return 'Obesity';
}

export const BMI_DISCLAIMER =
  'BMI is a screening measure with limited information about body composition. It does not diagnose health, and it is not used here to prescribe calories, training intensity or workout eligibility.';

/* ------------------------------------------------------------------ schedule */

/**
 * Sessions a template spreads across `n` training days.
 * Adaptive templates use the first N sessions (e.g. PPL: 3 days -> Push A, Pull A, Legs A;
 * 6 days -> the full A/B list). Non-adaptive templates only fit their exact session count.
 */
export function sessionsForDayCount(template: PlanTemplate, n: number) {
  if (template.adaptive) return template.sessions.slice(0, Math.min(n, template.sessions.length));
  return template.sessions.length === n ? template.sessions : [];
}

/** Does this template fit a member who has `n` training days on? */
export function templateFits(template: PlanTemplate, n: number): boolean {
  return n >= template.minDays && n <= template.maxDays;
}

export function templateFitMessage(template: PlanTemplate, n: number): string | null {
  if (templateFits(template, n)) return null;
  if (n < template.minDays)
    return `${template.name} needs at least ${template.minDays} training days — you have ${n} on.`;
  return `${template.name} supports at most ${template.maxDays} training days — you have ${n} on.`;
}

export interface DaySchedule {
  date: string;
  isoDay: IsoDay;
  type: DayType;
  /** Session label for a training day, e.g. "Push A". Null for non-training days. */
  sessionLabel: string | null;
  planDayId: string | null;
  /** True when this date was changed by a move/swap override. */
  overridden: boolean;
  paused: boolean;
  skipped: boolean;
}

/**
 * Derive one week of schedule from a user plan and its weekday map.
 * Training weekdays take the plan's sessions in order; the session index is the
 * position of that weekday among the week's training weekdays.
 */
export function deriveWeekSchedule(
  plan: UserPlan,
  weekStartDate: string,
  opts: {
    overrides?: Record<string, { movedLabel: string | null; movedPlanDayId: string | null }>;
    skips?: Record<string, string>;
    pauses?: { fromDate: string; throughDate: string }[];
  } = {},
): DaySchedule[] {
  const trainingDays = trainingWeekdays(plan.weekdayMap);
  const sessions = plan.sessions;
  const out: DaySchedule[] = [];
  for (let i = 0; i < 7; i++) {
    const date = addDaysISO(weekStartDate, i);
    const iso = isoWeekday(date);
    let type: DayType = plan.weekdayMap[iso];
    const override = opts.overrides?.[date];
    const paused =
      (opts.pauses ?? []).some((p) => date >= p.fromDate && date <= p.throughDate) && type === 'training';
    let sessionLabel: string | null = null;
    let planDayId: string | null = null;
    if (type === 'training' && !paused) {
      const idx = trainingDays.indexOf(iso);
      const session = sessions[idx % Math.max(1, sessions.length)];
      sessionLabel = session?.label ?? null;
      planDayId = session?.id ?? null;
    }
    if (override) {
      type = override.movedLabel ? 'training' : 'unscheduled';
      sessionLabel = override.movedLabel;
      planDayId = override.movedPlanDayId;
    }
    out.push({
      date,
      isoDay: iso,
      type,
      sessionLabel,
      planDayId,
      overridden: Boolean(override),
      paused,
      skipped: Boolean(opts.skips?.[date]),
    });
  }
  return out;
}

/** Monday (ISO week start) of the week containing `date`, honouring a custom week start. */
export function weekStartISO(date: string, weekStart: IsoDay): string {
  const iso = isoWeekday(date);
  const back = (iso - weekStart + 7) % 7;
  return addDaysISO(date, -back);
}

/* ------------------------------------------------------------------ day records, streaks, adherence */

export type DayStatus =
  | 'completed'
  | 'partial'
  | 'skipped'
  | 'missed'
  | 'upcoming'
  | 'scheduled'
  | 'rest'
  | 'recovery'
  | 'unscheduled'
  | 'paused';

export interface DayRecord {
  date: string;
  type: DayType;
  status: DayStatus;
  sessionLabel: string | null;
}

/**
 * Build dated records for a range from the plan schedule, sessions, skips and pauses.
 * A session's terminal status wins over the planned type; an unstarted due training
 * date becomes missed once the day has closed (date < today).
 */
export function buildDayRecords(
  plan: UserPlan | null,
  sessions: WorkoutSession[],
  skips: Record<string, string>,
  pauses: { fromDate: string; throughDate: string }[],
  overrides: Record<string, { movedLabel: string | null; movedPlanDayId: string | null }>,
  fromDate: string,
  toDate: string,
  today: string,
): DayRecord[] {
  const byDate = new Map<string, WorkoutSession>();
  for (const s of sessions) {
    const prev = byDate.get(s.localDate);
    if (!prev || (s.status === 'completed' && prev.status !== 'completed')) byDate.set(s.localDate, s);
  }
  const out: DayRecord[] = [];
  for (let d = fromDate; d <= toDate; d = addDaysISO(d, 1)) {
    const iso = isoWeekday(d);
    let type: DayType = plan ? plan.weekdayMap[iso] : 'unscheduled';
    const override = overrides[d];
    if (override) type = override.movedLabel ? 'training' : 'unscheduled';
    const paused = pauses.some((p) => d >= p.fromDate && d <= p.throughDate) && type === 'training';
    if (paused) type = 'rest';
    let sessionLabel: string | null = null;
    if (plan && type === 'training') {
      const trainingDays = trainingWeekdays(plan.weekdayMap);
      const idx = trainingDays.indexOf(iso);
      sessionLabel = plan.sessions[idx % Math.max(1, plan.sessions.length)]?.label ?? null;
    }
    if (override) sessionLabel = override.movedLabel;
    const session = byDate.get(d);
    let status: DayStatus;
    if (session) {
      status = session.status === 'completed' ? 'completed' : session.status === 'partial' ? 'partial' : 'scheduled';
      sessionLabel = session.planDayLabel;
    } else if (type !== 'training') {
      status = type === 'rest' ? 'rest' : type === 'recovery' ? 'recovery' : 'unscheduled';
    } else if (skips[d]) {
      status = 'skipped';
    } else if (d < today) {
      status = 'missed';
    } else if (d === today) {
      status = 'scheduled';
    } else {
      status = 'upcoming';
    }
    out.push({ date: d, type, status, sessionLabel });
  }
  return out;
}

/**
 * Current streak: consecutive completed due training dates, counting today once
 * when complete. Rest, active recovery, unscheduled and paused dates are neutral.
 * Partial, skipped or missed dates break the run. Extra sessions never double-count.
 */
export function computeCurrentStreak(records: DayRecord[], today: string): number {
  let streak = 0;
  const sorted = [...records].filter((r) => r.date <= today).sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const r of sorted) {
    if (r.type !== 'training') continue; // neutral
    if (r.status === 'completed') streak += 1;
    else if (r.status === 'partial' || r.status === 'skipped' || r.status === 'missed') break;
    else break; // today not yet done (scheduled) — stop, do not count past it
  }
  return streak;
}

export interface LongestStreak {
  length: number;
  startDate: string | null;
  endDate: string | null;
}

/** Longest run of completed training dates across the records, neutral days skipped over. */
export function computeLongestStreak(records: DayRecord[]): LongestStreak {
  const sorted = [...records].sort((a, b) => (a.date < b.date ? -1 : 1));
  let best: LongestStreak = { length: 0, startDate: null, endDate: null };
  let run = 0;
  let runStart: string | null = null;
  let lastCompleted: string | null = null;
  for (const r of sorted) {
    if (r.type !== 'training') continue;
    if (r.status === 'completed') {
      if (run === 0) runStart = r.date;
      run += 1;
      lastCompleted = r.date;
      if (run > best.length) best = { length: run, startDate: runStart, endDate: lastCompleted };
    } else if (r.status === 'partial' || r.status === 'skipped' || r.status === 'missed') {
      run = 0;
      runStart = null;
    }
    // scheduled/upcoming: neither count nor break
  }
  return best;
}

export interface Adherence {
  completed: number;
  partial: number;
  skipped: number;
  missed: number;
  upcoming: number;
  eligible: number;
  rate: number | null; // completed / elapsed eligible, null when no due dates
}

/**
 * Adherence = completed due training dates / elapsed eligible planned training dates.
 * Today enters both totals once the day closes (date < today) or when it already has
 * a terminal result. Paused and non-training dates are never eligible.
 */
export function computeAdherence(records: DayRecord[], today: string): Adherence {
  let completed = 0;
  let partial = 0;
  let skipped = 0;
  let missed = 0;
  let upcoming = 0;
  let eligible = 0;
  for (const r of records) {
    if (r.type !== 'training') continue;
    const elapsed = r.date < today || (r.date === today && r.status !== 'scheduled' && r.status !== 'upcoming');
    if (r.status === 'completed') {
      completed += 1;
      if (elapsed) eligible += 1;
    } else if (r.status === 'partial') {
      partial += 1;
      if (elapsed) eligible += 1;
    } else if (r.status === 'skipped') {
      skipped += 1;
      if (elapsed) eligible += 1;
    } else if (r.status === 'missed') {
      missed += 1;
      eligible += 1;
    } else {
      upcoming += 1;
    }
  }
  return {
    completed,
    partial,
    skipped,
    missed,
    upcoming,
    eligible,
    rate: eligible === 0 ? null : completed / eligible,
  };
}

/* ------------------------------------------------------------------ volume */

export function setVolumeKg(set: WorkoutSet, exercise: Exercise): number {
  if (set.kind === 'warmup') return 0;
  if (exercise.trackingMode === 'loaded' && set.reps != null && set.loadKg != null) {
    const perSet = set.loadKg * set.reps;
    return exercise.loadBasis === 'per-hand' ? perSet * 2 : perSet;
  }
  return 0;
}

export function sessionVolumeKg(session: WorkoutSession, lookup: (slug: string) => Exercise | undefined): number {
  let total = 0;
  for (const ex of session.exercises) {
    const exercise = lookup(ex.exerciseSlug);
    if (!exercise) continue;
    for (const set of ex.sets) total += setVolumeKg(set, exercise);
  }
  return total;
}

export function countWorkingSets(session: WorkoutSession): number {
  return session.exercises.reduce((n, ex) => n + ex.sets.filter((s) => s.kind === 'working').length, 0);
}

/* ------------------------------------------------------------------ progression */

export interface ExposureSet {
  reps: number;
  loadKg: number | null;
}
export interface Exposure {
  date: string;
  sets: ExposureSet[];
}

export interface ProgressionSuggestion {
  offer: boolean;
  reason: string;
  proposedLoadKg: number | null;
  proposedNote: string | null;
}

const SMALLEST_INCREMENT_KG: Record<string, number> = {
  dumbbell: 2,
  barbell: 2.5,
  kettlebell: 4,
  cable: 2.5,
  machine: 2.5,
  bodyweight: 0,
  band: 1,
};

/** Smallest configured increment for an exercise, based on its equipment. */
export function smallestIncrementKg(exercise: Exercise): number {
  for (const eq of exercise.equipment) {
    const key = eq.toLowerCase();
    if (key.includes('dumbbell')) return SMALLEST_INCREMENT_KG.dumbbell;
    if (key.includes('barbell')) return SMALLEST_INCREMENT_KG.barbell;
    if (key.includes('kettlebell')) return SMALLEST_INCREMENT_KG.kettlebell;
    if (key.includes('cable')) return SMALLEST_INCREMENT_KG.cable;
    if (key.includes('machine')) return SMALLEST_INCREMENT_KG.machine;
    if (key.includes('band')) return SMALLEST_INCREMENT_KG.band;
  }
  return 2.5;
}

/**
 * Progression rule (spec § Progressive overload):
 * after two consecutive exposures where ALL working sets hit the top of the rep
 * range, with no discomfort flag, offer the smallest increment.
 * Bodyweight: suggest an extra rep / harder variant. Assisted: suggest less assistance.
 */
export function suggestProgression(
  exercise: Exercise,
  target: { repsMin: number; repsMax: number; workingSets: number; loadKg?: number },
  exposures: Exposure[],
  discomfortFlagged: boolean,
): ProgressionSuggestion {
  if (discomfortFlagged) {
    return {
      offer: false,
      reason: 'No increase suggested — you flagged discomfort or technique issues. Repeat the current load, or choose a reviewed alternative.',
      proposedLoadKg: null,
      proposedNote: null,
    };
  }
  const eligible = exposures.slice(-2);
  if (eligible.length < 2) {
    return {
      offer: false,
      reason: 'Keep the current load — two full exposures at the top of the rep range are needed before an increase is offered.',
      proposedLoadKg: null,
      proposedNote: null,
    };
  }
  const allAtTop = eligible.every(
    (e) =>
      e.sets.length >= target.workingSets &&
      e.sets.slice(0, target.workingSets).every((s) => s.reps >= target.repsMax),
  );
  if (!allAtTop) {
    return {
      offer: false,
      reason: 'Keep the current load — not every working set reached the top of the rep range in the last two sessions.',
      proposedLoadKg: null,
      proposedNote: null,
    };
  }
  if (exercise.trackingMode === 'bodyweight') {
    return {
      offer: true,
      reason: `You hit ${target.repsMax} reps on every working set twice in a row. Add a rep per set, or try a reviewed harder variant.`,
      proposedLoadKg: null,
      proposedNote: 'Add 1 rep per set',
    };
  }
  if (exercise.trackingMode === 'assisted') {
    return {
      offer: true,
      reason: 'You hit the top of the rep range twice in a row. Reduce the assistance by one equipment step.',
      proposedLoadKg: null,
      proposedNote: 'Reduce assistance by one step',
    };
  }
  if (exercise.trackingMode === 'loaded' && target.loadKg != null) {
    const step = smallestIncrementKg(exercise);
    const basis = exercise.loadBasis === 'per-hand' ? 'per hand' : 'total';
    return {
      offer: true,
      reason: `You hit ${target.repsMax} reps on every working set twice in a row at ${target.loadKg} kg ${basis}. The smallest next step is ${target.loadKg + step} kg ${basis}.`,
      proposedLoadKg: target.loadKg + step,
      proposedNote: null,
    };
  }
  return {
    offer: true,
    reason: 'You hit the top of the rep range twice in a row. A small reviewed increase is available.',
    proposedLoadKg: null,
    proposedNote: 'Increase slightly',
  };
}

/** Last two completed exposures for one exercise variant, from session history. */
export function exposuresForExercise(
  sessions: WorkoutSession[],
  exerciseSlug: string,
  loadBasis: string | undefined,
): Exposure[] {
  const out: Exposure[] = [];
  const done = sessions
    .filter((s) => s.status === 'completed' || s.status === 'partial')
    .sort((a, b) => (a.localDate < b.localDate ? -1 : 1));
  for (const s of done) {
    for (const ex of s.exercises) {
      if (ex.exerciseSlug !== exerciseSlug) continue;
      if (ex.target.loadBasis && loadBasis && ex.target.loadBasis !== loadBasis) continue;
      const working = ex.sets.filter((set) => set.kind === 'working' && set.reps != null);
      if (working.length === 0) continue;
      out.push({
        date: s.localDate,
        sets: working.map((set) => ({ reps: set.reps as number, loadKg: set.loadKg ?? null })),
      });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ nutrition */

/** Nutrients in `grams` of a food whose values are per 100 g. Sums canonical values before rounding. */
export function nutrientsForGrams(
  per100g: { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null },
  grams: number,
): { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null } {
  const scale = grams / 100;
  const conv = (v: number | null) => (v === null ? null : Math.round(v * scale * 10) / 10);
  return { kcal: conv(per100g.kcal), proteinG: conv(per100g.proteinG), carbG: conv(per100g.carbG), fatG: conv(per100g.fatG) };
}

/** Scale a per-serving recipe to `servings` servings. */
export function scaleRecipeNutrition(
  perServing: { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null },
  servings: number,
): { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null } {
  const conv = (v: number | null) => (v === null ? null : Math.round(v * servings * 10) / 10);
  return { kcal: conv(perServing.kcal), proteinG: conv(perServing.proteinG), carbG: conv(perServing.carbG), fatG: conv(perServing.fatG) };
}

export type NutritionTotals = { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null };

/** Sum nutrition across entries, preserving nulls (unknown stays unknown, with coverage). */
export function sumNutrition(
  entries: NutritionTotals[],
): { totals: NutritionTotals; knownCount: number; totalCount: number } {
  const totals: NutritionTotals = { kcal: null, proteinG: null, carbG: null, fatG: null };
  let known = 0;
  for (const e of entries) {
    const allKnown = e.kcal !== null && e.proteinG !== null && e.carbG !== null && e.fatG !== null;
    if (allKnown) known += 1;
    (Object.keys(totals) as (keyof NutritionTotals)[]).forEach((k) => {
      if (e[k] !== null) totals[k] = Math.round(((totals[k] ?? 0) + (e[k] as number)) * 10) / 10;
    });
  }
  return { totals, knownCount: known, totalCount: entries.length };
}

/* ------------------------------------------------------------------ weight log */

/** Seven-calendar-day averages, only for windows with at least 3 measurements. */
export function sevenDayAverages(
  entries: { date: string; kg: number }[],
): { date: string; avgKg: number; count: number }[] {
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? -1 : 1));
  const out: { date: string; avgKg: number; count: number }[] = [];
  for (const e of sorted) {
    const window = sorted.filter((x) => x.date <= e.date && diffDaysISO(x.date, e.date) < 7);
    if (window.length >= 3) {
      const avg = window.reduce((s, x) => s + x.kg, 0) / window.length;
      out.push({ date: e.date, avgKg: Math.round(avg * 10) / 10, count: window.length });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ misc */

export function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
