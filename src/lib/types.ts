import type { Exercise, LoadBasis } from '@/data/exercises';

/** ISO weekday: 1 = Monday … 7 = Sunday */
export type IsoDay = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type DayType = 'training' | 'rest' | 'recovery' | 'unscheduled';

/** Per-weekday setting chosen by the member. Every weekday has its own type. */
export type WeekdayMap = Record<IsoDay, DayType>;

export const WEEKDAYS: { iso: IsoDay; short: string; long: string }[] = [
  { iso: 1, short: 'Mon', long: 'Monday' },
  { iso: 2, short: 'Tue', long: 'Tuesday' },
  { iso: 3, short: 'Wed', long: 'Wednesday' },
  { iso: 4, short: 'Thu', long: 'Thursday' },
  { iso: 5, short: 'Fri', long: 'Friday' },
  { iso: 6, short: 'Sat', long: 'Saturday' },
  { iso: 7, short: 'Sun', long: 'Sunday' },
];

export function defaultWeekdayMap(): WeekdayMap {
  // Reference schedule: Sat–Thu training, Friday rest.
  return { 1: 'training', 2: 'training', 3: 'training', 4: 'training', 5: 'rest', 6: 'training', 7: 'training' };
}

export function trainingDayCount(map: WeekdayMap): number {
  return (Object.values(map) as DayType[]).filter((t) => t === 'training').length;
}

/** Ordered training weekdays, e.g. [1,2,3,4,6,7] for the reference schedule. */
export function trainingWeekdays(map: WeekdayMap): IsoDay[] {
  return WEEKDAYS.filter((d) => map[d.iso] === 'training').map((d) => d.iso);
}

export interface PlanDayExercise {
  id: string;
  exerciseSlug: string;
  warmupSets: number;
  workingSets: number;
  repsMin: number;
  repsMax: number;
  /** For timed exercises, target seconds per set (repsMin/repsMax unused). */
  durationSeconds?: number;
  restSeconds: number;
  loadKg?: number;
  loadBasis?: LoadBasis;
  rir?: number;
  required: boolean;
  /** Short coaching cue shown with this exercise in the plan (our own wording). */
  note?: string;
}

export interface PlanDay {
  id: string;
  label: string;
  exercises: PlanDayExercise[];
}

export interface PlanTemplate {
  id: string;
  name: string;
  shortName: string;
  description: string;
  /** Minimum / maximum training days this template can spread across. */
  minDays: number;
  maxDays: number;
  /** True when the session list adapts to the chosen day count (first N sessions). */
  adaptive: boolean;
  experience: ('Beginner' | 'Intermediate' | 'Advanced')[];
  goalTags: string[];
  equipment: string[];
  durationMin: number;
  /** Where this template trains: 'gym' (needs gym kit), 'home' (dumbbell / band / bodyweight only), or 'both'. Defaults to 'gym'. */
  mode?: 'gym' | 'home' | 'both';
  /** Ordered session list. For adaptive templates, the first N are used for N training days. */
  sessions: PlanDay[];
  version: string;
  reviewer: string;
}

export interface UserPlan {
  id: string;
  templateId: string | null;
  name: string;
  kind: 'template' | 'custom';
  weekdayMap: WeekdayMap;
  /** Ordered session list (private copy of the template's, or custom). */
  sessions: PlanDay[];
  /** Sessions used when fewer/more days are on: derived from sessions + weekdayMap. */
  createdAt: string;
  active: boolean;
  archivedAt: string | null;
  /** Date from which the current weekdayMap / sessions apply (YYYY-MM-DD). */
  effectiveFrom: string;
}

export type SessionStatus = 'in_progress' | 'completed' | 'partial' | 'abandoned';
export type SetKind = 'warmup' | 'working';
export type SyncStatus = 'pending' | 'synced';

export interface WorkoutSet {
  id: string;
  position: number;
  kind: SetKind;
  side: 'both' | 'left' | 'right';
  reps?: number;
  loadKg?: number;
  assistanceKg?: number;
  durationS?: number;
  distanceM?: number;
  rir?: number;
  note?: string;
  status: SyncStatus;
  createdAt: string;
}

export interface SessionExercise {
  id: string;
  exerciseSlug: string;
  position: number;
  target: PlanDayExercise;
  state: 'queued' | 'active' | 'finished' | 'substituted' | 'skipped';
  substitutedForSlug?: string;
  discomfort?: boolean;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  /** Local calendar date the session belongs to (YYYY-MM-DD). */
  localDate: string;
  planDayId: string | null;
  planDayLabel: string;
  status: SessionStatus;
  startedAt: string;
  endedAt: string | null;
  memberNote?: string;
  exercises: SessionExercise[];
  version: number;
}

export type SkipReason =
  | 'Illness'
  | 'Injury or pain'
  | 'Travel'
  | 'Work or family'
  | 'Low energy'
  | 'Gym closed'
  | 'Other';

export interface PauseWindow {
  id: string;
  fromDate: string; // YYYY-MM-DD
  throughDate: string; // YYYY-MM-DD
}

export interface DateOverride {
  /** Destination session label moved onto this date, or null when the date was cleared. */
  movedLabel: string | null;
  movedPlanDayId: string | null;
  /** The date the session was moved from. */
  sourceDate: string;
  kind: 'move' | 'swap';
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  kg: number;
  note?: string;
}

export interface PlannedMeal {
  id: string;
  recipeId: string | null;
  customLabel: string | null;
  grams: number | null;
  servings: number;
  /** Nutrition snapshot taken at planning time (per the planned portion). */
  nutrition: { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null };
}

export interface FoodLogEntry {
  id: string;
  date: string;
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  sourcePlannedMealId: string | null;
  label: string;
  recipeId: string | null;
  grams: number | null;
  servings: number;
  /** Snapshot preserved at log time; recipe edits later never change this. */
  nutrition: { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null };
  loggedAt: string;
}

export interface ProgressionDecision {
  id: string;
  exerciseSlug: string;
  ruleVersion: string;
  priorValue: string;
  proposedValue: string;
  status: 'offered' | 'accepted' | 'kept' | 'dismissed';
  decidedAt: string | null;
  reason: string;
}

export interface Profile {
  email: string | null;
  displayName: string;
  ageBand: '18-19' | '20+' | null;
  timezone: string;
  weekStart: IsoDay;
  massUnit: 'kg' | 'lb';
  lengthUnit: 'cm' | 'ft-in';
  browseOnly: boolean;
  hideCalories: boolean;
  remindersEnabled: boolean;
  reminderTime: string; // HH:MM local
  mealReminderEnabled: boolean;
  quietStart: string; // HH:MM
  quietEnd: string; // HH:MM
  /** App colour theme. Light is the default; dark is the near-black + green reference look. */
  theme: 'light' | 'dark';
  /** Where the user trains: 'gym' (full kit) or 'home' (dumbbell / band / bodyweight). Drives template, library and swap filtering. */
  gymMode: 'gym' | 'home';
}

export type TrainingMode = 'gym' | 'home';

export interface OnboardingData {
  step: number;
  goal: string | null;
  targetWeightKg: number | null;
  targetDate: string | null;
  personalNote: string;
  experience: 'Beginner' | 'Intermediate' | 'Advanced' | null;
  gymMode: 'gym' | 'home' | null;
  equipment: string[];
  durationMin: number;
  heightCm: number | null;
  weightKg: number | null;
  dietTags: string[];
  allergens: string[];
  mealCount: number;
  nutritionTargets: { kcal: number | null; proteinG: number | null; carbG: number | null; fatG: number | null };
  chosenTemplateId: string | null;
  completed: boolean;
}

export interface AppState {
  accountId: string;
  profile: Profile;
  onboarding: OnboardingData;
  plans: UserPlan[];
  activePlanId: string | null;
  /** date -> override (move/swap destination) */
  overrides: Record<string, DateOverride>;
  /** date -> skip reason */
  skips: Record<string, SkipReason>;
  pauses: PauseWindow[];
  sessions: WorkoutSession[];
  weightLog: WeightEntry[];
  /** date -> slot -> planned meals */
  mealPlan: Record<string, Record<string, PlannedMeal[]>>;
  foodLog: FoodLogEntry[];
  progressionDecisions: ProgressionDecision[];
  /** date -> exerciseSlug -> true when the member flagged discomfort in that session */
  discomfortFlags: Record<string, Record<string, boolean>>;
  starterMealsSeeded: boolean;
  demoSeeded: boolean;
  createdAt: string;
}

export type { Exercise };
