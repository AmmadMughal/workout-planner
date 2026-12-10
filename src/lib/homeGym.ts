import { EXERCISES, getExercise } from '@/data/exercises';
import type { Exercise } from '@/data/exercises';
import type { TrainingMode } from '@/lib/types';

/**
 * Home / Gym mode.
 *
 * Gym-only equipment is the kit you only find in a gym: barbells, cable
 * stacks, machines, a pull-up bar and cardio machines. Everything else —
 * bodyweight, dumbbells, resistance bands, kettlebells, a bench — is
 * treated as home-usable, because it fits in a living room.
 */
export const GYM_ONLY_EQUIPMENT = ['Barbell', 'Cable', 'Machine', 'Pull-up bar', 'Cardio equipment'] as const;

/** The strictest home kit: no equipment, a dumbbell, or a band. Used by the library's "Home" filter. */
export const HOME_EQUIPMENT_STRICT = ['Bodyweight', 'Dumbbell', 'Resistance band'] as const;

/**
 * Exercises that need only a sturdy fixed bar or table edge at home, even
 * though the library lists a barbell among their equipment. Inverted rows
 * are the canonical example: any fixed bar works, it is not a barbell lift.
 */
const HOME_FRIENDLY_OVERRIDES = new Set<string>(['inverted-row']);

export function isGymOnly(ex: Exercise): boolean {
  return ex.equipment.some((e) => (GYM_ONLY_EQUIPMENT as readonly string[]).includes(e)) && !HOME_FRIENDLY_OVERRIDES.has(ex.slug);
}

export function isHomeFriendly(ex: Exercise): boolean {
  return !isGymOnly(ex);
}

export function isStrictHome(ex: Exercise): boolean {
  return ex.equipment.length > 0 && ex.equipment.every((e) => (HOME_EQUIPMENT_STRICT as readonly string[]).includes(e));
}

/**
 * The home version of an exercise: the exercise itself when it is already
 * home-friendly, otherwise the first listed alternative that is. Returns
 * null only when no reviewed home swap exists.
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

/** The slug to train at home for a given exercise (itself, or its home swap). */
export function swapForHome(slug: string): string | null {
  const alt = homeAlternativeFor(slug);
  return alt ? alt.slug : null;
}

export function filterExercisesForMode(list: Exercise[], mode: TrainingMode): Exercise[] {
  if (mode === 'gym') return list;
  return list.filter(isHomeFriendly);
}

/** All exercises in the library that need gym-only kit. */
export function gymOnlyExercises(): Exercise[] {
  return EXERCISES.filter(isGymOnly);
}
