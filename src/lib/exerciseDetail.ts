import { EXERCISES, type Exercise, type Muscle } from '@/data/exercises';

/**
 * Per-exercise detail content, derived only from the exercise's own
 * catalogue fields (name, muscles, equipment, level, setup, start/end,
 * cues and don'ts).
 *
 * This file deliberately does NOT generate benefits, routines, FAQs,
 * mistake explanations or extra muscle roles from the movement pattern:
 * the pattern taxonomy groups isolation, machine, stretch and cardio
 * exercises with compound lifts, so pattern templates produced confident
 * but wrong claims (lateral raises as overhead pressing, leg curls as
 * hinges, five-tier anatomy tables). Fewer claims, each one traceable to
 * the catalogue entry. Sets and reps come from the user's plan, not here.
 */

export interface MuscleRoles {
  /** The first primary muscle in the catalogue. */
  target: Muscle;
  /** The remaining primary and secondary muscles in the catalogue. */
  synergists: Muscle[];
  /** Always empty: not authored per exercise, so not claimed. */
  dynamicStabilizers: Muscle[];
  /** Always empty: not authored per exercise, so not claimed. */
  stabilizers: Muscle[];
  /** Always empty: not authored per exercise, so not claimed. */
  antagonistStabilizers: Muscle[];
}

export interface RoutineVariant {
  sets: string;
  reps: string;
  rest: string;
  note: string;
}

export interface RoutinePlan {
  beginner: RoutineVariant;
  hypertrophy: RoutineVariant;
  strength: RoutineVariant;
}

export interface Faq {
  q: string;
  a: string;
}

export interface MistakeWithWhy {
  mistake: string;
  /** Empty unless a reason is authored for that specific mistake. */
  why: string;
}

export interface ExerciseDetail {
  overview: string;
  steps: string[];
  /** The exercise's own cues. */
  tips: string[];
  mistakes: MistakeWithWhy[];
  /** Always empty: no generated benefit or health claims. */
  benefits: string[];
  /** Always null: sets and reps come from the user's plan. */
  routine: RoutinePlan | null;
  roles: MuscleRoles;
  /** Always empty: no generated FAQs. */
  faqs: Faq[];
  related: Exercise[];
}

/** Stretch / mobility entries: catalogue muscles are the area involved, not muscles being trained for strength. */
const STRETCH_SLUGS = new Set(['cat-cow', 'world-greatest-stretch', 'childs-pose', 'standing-quad-stretch', 'arm-circle']);
const CARDIO_SLUGS = new Set(['treadmill-walk', 'stationary-cycle', 'jumping-jack']);
/** Done one side at a time; the written setup says so too. */
const PER_SIDE_SLUGS = new Set([
  'cable-lateral-raise', 'dumbbell-row', 'single-leg-romanian-deadlift',
  'bulgarian-split-squat', 'step-up', 'side-plank', 'pallof-press',
  'cable-woodchop', 'world-greatest-stretch', 'side-lying-leg-raise',
  'clamshell', 'standing-quad-stretch',
]);

export function getMuscleRoles(ex: Exercise): MuscleRoles {
  const target = ex.primaryMuscles[0];
  const synergists = [...ex.primaryMuscles.slice(1), ...ex.secondaryMuscles].filter(
    (m, i, all) => m !== target && all.indexOf(m) === i,
  );
  return { target, synergists, dynamicStabilizers: [], stabilizers: [], antagonistStabilizers: [] };
}

function muscleList(muscles: Muscle[]): string {
  return muscles.map((m) => m.toLowerCase()).join(', ');
}

export function getOverview(ex: Exercise): string {
  const equipment =
    ex.equipment.length === 1 && ex.equipment[0] === 'Bodyweight'
      ? 'No equipment is needed.'
      : `Equipment: ${ex.equipment.join(', ')}.`;
  const level = `The library lists it as ${ex.level.toLowerCase()} level.`;
  if (STRETCH_SLUGS.has(ex.slug)) {
    return `${ex.name} is a gentle mobility or stretch movement involving the ${muscleList(ex.primaryMuscles)}. ${equipment} ${level}`;
  }
  if (CARDIO_SLUGS.has(ex.slug)) {
    return `${ex.name} is a cardio exercise. The main muscles listed are the ${muscleList(ex.primaryMuscles)}. ${equipment} ${level}`;
  }
  const roles = getMuscleRoles(ex);
  const also = roles.synergists.length > 0 ? `, with the ${muscleList(roles.synergists)} also working` : '';
  return `${ex.name} mainly trains the ${roles.target.toLowerCase()}${also}. ${equipment} ${level}`;
}

export function getHowToSteps(ex: Exercise): string[] {
  const steps: string[] = [];
  if (ex.setup) steps.push(`Setup: ${ex.setup}`);
  steps.push(`Starting position: ${ex.startDescription}`);
  steps.push(...ex.cues);
  steps.push(`End position: ${ex.endDescription}`);
  if (PER_SIDE_SLUGS.has(ex.slug)) {
    steps.push('Finish the set on one side, then repeat on the other side.');
  } else if (CARDIO_SLUGS.has(ex.slug)) {
    steps.push('Ease off gradually at the end rather than stopping suddenly.');
  } else if (STRETCH_SLUGS.has(ex.slug)) {
    steps.push('Come out of the position slowly.');
  } else if (ex.trackingMode === 'timed') {
    steps.push('Stop the set when your position changes, and come out of it under control.');
  } else if (ex.trackingMode === 'distance') {
    steps.push('Stop at the planned distance and set up the same way for the next set.');
  } else {
    steps.push('Return to the starting position with control for each rep, and finish the set while your form still holds.');
  }
  // Drop only exact repeats; setup, start, cues and end are authored to
  // be sequential, so no fuzzy dedupe that could delete the end position.
  return steps.filter((s, i) => steps.indexOf(s) === i);
}

/** No pattern-blind explanations: a reason is shown only if authored per mistake, and none are yet. */
export function whyItMatters(_mistake: string): string {
  return '';
}

/** No generated routine cards: sets, reps and rest come from the user's plan. */
export function getRoutine(_ex: Exercise): RoutinePlan | null {
  return null;
}

/** No generated FAQs. */
export function getFaqs(_ex: Exercise): Faq[] {
  return [];
}

/**
 * Related by shared catalogue muscles and equipment only. Movement
 * pattern is not scored, because the pattern taxonomy groups unlike
 * exercises together, and no claim is made that these are equivalent.
 */
export function getRelatedExercises(ex: Exercise): Exercise[] {
  const scored = EXERCISES.filter((e) => e.slug !== ex.slug).map((e) => {
    let score = 0;
    for (const m of e.primaryMuscles) if (ex.primaryMuscles.includes(m)) score += 3;
    for (const m of e.secondaryMuscles) if (ex.primaryMuscles.includes(m)) score += 1;
    for (const m of e.primaryMuscles) if (ex.secondaryMuscles.includes(m)) score += 1;
    for (const eq of e.equipment) if (ex.equipment.includes(eq) && eq !== 'Bodyweight') score += 1;
    return { e, score };
  });
  return scored
    .filter((s) => s.score >= 3)
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, 4)
    .map((s) => s.e);
}

export function getExerciseDetail(ex: Exercise): ExerciseDetail {
  return {
    overview: getOverview(ex),
    steps: getHowToSteps(ex),
    tips: ex.cues,
    mistakes: ex.donts.map((m) => ({ mistake: m, why: '' })),
    benefits: [],
    routine: null,
    roles: getMuscleRoles(ex),
    faqs: [],
    related: getRelatedExercises(ex),
  };
}

/**
 * No GIFs are published. The previous GIFs were renders of the procedural
 * 3D viewer and inherited its errors (wrong equipment, orientation or
 * joint action for most exercises), so they are not shown as technique
 * demonstrations. Kept as an empty list plus a null-returning lookup so
 * existing callers fall through to photo / video / written instructions.
 */
export const RENDERED_GIF_SLUGS: string[] = [];

export function gifPathFor(_slug: string): string | null {
  return null;
}
