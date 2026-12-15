import { EXERCISES, getExercise } from '@/data/exercises';
import type { Exercise } from '@/data/exercises';
import type { TrainingMode } from '@/lib/types';

/**
 * Home / Gym mode.
 *
 * "Gym-only" means the catalogue equipment is normally found in a gym:
 * barbells, cable stacks, machines, a pull-up bar, parallel bars and
 * cardio machines. Everything else can be done at home *if the person has
 * the listed kit* — dumbbells, a bench, a kettlebell, a band, a step or a
 * sturdy fixed bar are still equipment, so copy must name them (see
 * requiredKitFor) rather than calling the exercise equipment-free.
 */
export const GYM_ONLY_EQUIPMENT = ['Barbell', 'Cable', 'Machine', 'Pull-up bar', 'Parallel bars', 'Cardio equipment'] as const;

/** The strictest home kit: no equipment, a dumbbell, or a band. Used by the library's "Home" filter. */
export const HOME_EQUIPMENT_STRICT = ['Bodyweight', 'Dumbbell', 'Resistance band'] as const;

export function isGymOnly(ex: Exercise): boolean {
  return ex.equipment.some((e) => (GYM_ONLY_EQUIPMENT as readonly string[]).includes(e));
}

export function isHomeFriendly(ex: Exercise): boolean {
  return !isGymOnly(ex);
}

export function isStrictHome(ex: Exercise): boolean {
  return ex.equipment.length > 0 && ex.equipment.every((e) => (HOME_EQUIPMENT_STRICT as readonly string[]).includes(e));
}

/** Exact kit wording where the equipment enum alone would mislead. */
const KIT_NOTES: Record<string, string> = {
  'inverted-row': 'a sturdy fixed bar that can support your body weight and cannot tip or slide',
  dip: 'parallel bars or a dip station',
  'calf-raise': 'a sturdy step and something to hold for balance',
  'step-up': 'a sturdy step or box, plus dumbbells if using weight',
  'bulgarian-split-squat': 'a stable bench or step (dumbbells optional)',
  'treadmill-walk': 'a treadmill',
  'stationary-cycle': 'a stationary bike',
  'pull-up': 'a pull-up bar, plus an assisted station or band if you use assistance',
  'chin-up': 'a pull-up bar, plus an assisted station or band if you use assistance',
  'band-pull-apart': 'a light resistance band',
  'pallof-press': 'a cable station, or a band anchored at chest height',
};

/** What the exercise actually needs, in words safe to show to the user. */
export function requiredKitFor(ex: Exercise): string {
  const note = KIT_NOTES[ex.slug];
  if (note) return note;
  const kit = ex.equipment.filter((e) => e !== 'Bodyweight');
  if (kit.length === 0) return 'no equipment';
  return kit.join(' and ').toLowerCase();
}

/**
 * The home version of an exercise: the exercise itself when it can be done
 * at home with its listed kit, otherwise the first listed alternative
 * that can. A substitute is not the same exercise and may train the
 * muscles differently; returns null rather than inventing a swap.
 */
export function homeAlternativeFor(slug: string): Exercise | null {
  const ex = getExercise(slug);
  if (!ex) return null;
  if (isHomeFriendly(ex)) return ex;
  for (const alt of ex.alternatives) {
    const candidate = getExercise(alt);
    if (candidate && isHomeFriendly(candidate)) return candidate;
  }
  return null;
}

/** Honest one-line home/gym wording for an exercise, naming the kit. */
export function homeKitNoteFor(slug: string): string | null {
  const ex = getExercise(slug);
  if (!ex) return null;
  if (isHomeFriendly(ex)) {
    const kit = requiredKitFor(ex);
    return kit === 'no equipment'
      ? 'Can be done at home with no equipment.'
      : `Can be done at home if you have ${kit}.`;
  }
  const alt = homeAlternativeFor(slug);
  if (!alt) return `Needs ${requiredKitFor(ex)}. No home substitute is listed for this one.`;
  const kit = requiredKitFor(alt);
  return `Needs ${requiredKitFor(ex)}. ${alt.name} is a home substitute, not the same exercise${kit === 'no equipment' ? ', and needs no equipment' : `, and needs ${kit}`}.`;
}

/** The slug to train at home for a given exercise (itself, or its home substitute). */
export function swapForHome(slug: string): string | null {
  const alt = homeAlternativeFor(slug);
  return alt ? alt.slug : null;
}

export function filterExercisesForMode(list: Exercise[], mode: TrainingMode): Exercise[] {
  if (mode === 'gym') return list;
  return list.filter(isHomeFriendly);
}

/** All exercises in the library that need gym kit. */
export function gymOnlyExercises(): Exercise[] {
  return EXERCISES.filter(isGymOnly);
}
