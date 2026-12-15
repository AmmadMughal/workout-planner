import { describe, expect, it } from 'vitest';
import { EXERCISES, getExercise } from '@/data/exercises';
import { getTemplate, templatesForMode } from '@/data/templates';
import {
  filterExercisesForMode,
  homeAlternativeFor,
  isGymOnly,
  isHomeFriendly,
  homeKitNoteFor,
  requiredKitFor,
  swapForHome,
} from '@/lib/homeGym';

function pplSlugs(): string[] {
  const ppl = getTemplate('ppl-6d');
  if (!ppl) throw new Error('ppl-6d template missing');
  return [...new Set(ppl.sessions.flatMap((d) => d.exercises.map((e) => e.exerciseSlug)))];
}

describe('Home / Gym mode', () => {
  it('every PPL exercise has a home alternative', () => {
    for (const slug of pplSlugs()) {
      const swap = swapForHome(slug);
      expect(swap, `${slug} home swap`).toBeTruthy();
      const alt = swap ? getExercise(swap) : undefined;
      expect(alt, `${slug} swap exists`).toBeTruthy();
      expect(isHomeFriendly(alt!), `${slug} swap ${swap} is home-friendly`).toBe(true);
    }
  });

  it('the four previously-missing swaps now resolve', () => {
    expect(homeAlternativeFor('pull-up')?.slug).toBe('inverted-row');
    expect(homeAlternativeFor('wide-grip-lat-pulldown')?.slug).toBe('inverted-row');
    expect(homeAlternativeFor('close-grip-lat-pulldown')?.slug).toBe('inverted-row');
    expect(homeAlternativeFor('leg-press')?.slug).toBe('goblet-squat');
  });

  it('Home mode filters out barbell / cable / machine-only exercises', () => {
    const home = filterExercisesForMode(EXERCISES, 'home');
    expect(home.length).toBeGreaterThan(0);
    expect(home.length).toBeLessThan(EXERCISES.length);
    for (const ex of home) {
      expect(isGymOnly(ex), `${ex.slug} is home-friendly`).toBe(false);
    }
    for (const slug of ['barbell-squat', 'barbell-bench-press', 'leg-press', 'cable-crossover', 'seated-cable-row']) {
      expect(home.map((e) => e.slug), slug).not.toContain(slug);
    }
    for (const slug of ['push-up', 'goblet-squat', 'dumbbell-row', 'band-pull-apart', 'plank']) {
      expect(home.map((e) => e.slug), slug).toContain(slug);
    }
  });

  it('Gym mode keeps every exercise, including gym-only ones', () => {
    const gym = filterExercisesForMode(EXERCISES, 'gym');
    expect(gym.length).toBe(EXERCISES.length);
    for (const slug of ['barbell-squat', 'leg-press', 'cable-crossover', 'pull-up']) {
      expect(gym.map((e) => e.slug), slug).toContain(slug);
    }
  });

  it('the Home PPL mirrors the gym PPL structure with home-only exercises', () => {
    const gym = getTemplate('ppl-6d')!;
    const home = getTemplate('ppl-6d-home')!;
    expect(home.sessions.length).toBe(gym.sessions.length);
    expect(home.sessions.map((d) => d.label)).toEqual(gym.sessions.map((d) => d.label));
    for (let i = 0; i < gym.sessions.length; i++) {
      expect(home.sessions[i].exercises.length).toBe(gym.sessions[i].exercises.length);
      for (let j = 0; j < gym.sessions[i].exercises.length; j++) {
        const g = gym.sessions[i].exercises[j];
        const h = home.sessions[i].exercises[j];
        expect(h.workingSets).toBe(g.workingSets);
        expect(h.repsMin).toBe(g.repsMin);
        expect(h.repsMax).toBe(g.repsMax);
        expect(h.restSeconds).toBe(g.restSeconds);
        const alt = getExercise(h.exerciseSlug);
        expect(alt, `home PPL ${h.exerciseSlug}`).toBeTruthy();
        expect(isHomeFriendly(alt!), `home PPL ${h.exerciseSlug} is home-friendly`).toBe(true);
      }
    }
  });

  it('the Home template family exists and is home-only', () => {
    const home = getTemplate('home-full-body')!;
    expect(home.minDays).toBe(2);
    expect(home.maxDays).toBe(3);
    for (const d of home.sessions) {
      for (const pe of d.exercises) {
        expect(isHomeFriendly(getExercise(pe.exerciseSlug)!), `home-full-body ${pe.exerciseSlug}`).toBe(true);
      }
    }
    expect(getTemplate('home-bodyweight')).toBeTruthy();
  });

  it('templatesForMode splits gym and home correctly', () => {
    const homeIds = templatesForMode('home').map((t) => t.id);
    const gymIds = templatesForMode('gym').map((t) => t.id);
    expect(homeIds).toContain('ppl-6d-home');
    expect(homeIds).toContain('home-full-body');
    expect(homeIds).toContain('home-bodyweight');
    expect(homeIds).not.toContain('ppl-6d');
    expect(gymIds).toContain('ppl-6d');
    expect(gymIds).not.toContain('ppl-6d-home');
  });
  it('kit wording names the actual equipment and never calls a substitute the same exercise', () => {
    expect(requiredKitFor(getExercise('inverted-row')!)).toMatch(/sturdy fixed bar/);
    expect(requiredKitFor(getExercise('dip')!)).toMatch(/parallel bars/);
    expect(requiredKitFor(getExercise('push-up')!)).toBe('no equipment');
    expect(homeKitNoteFor('dumbbell-bench-press')).toMatch(/if you have dumbbell and bench/);
    expect(homeKitNoteFor('dumbbell-bench-press')).not.toMatch(/no (gym )?kit|no equipment/);
    expect(homeKitNoteFor('barbell-squat')).toMatch(/not the same exercise/);
    expect(homeKitNoteFor('treadmill-walk')).toMatch(/treadmill.*No home substitute/);
    // Parallel bars are gym kit; the dip swaps to a push-up at home.
    expect(isGymOnly(getExercise('dip')!)).toBe(true);
    expect(homeAlternativeFor('dip')?.slug).toBe('push-up');
    // A fixed bar is usable at home, but the note says it must be sturdy.
    expect(isHomeFriendly(getExercise('inverted-row')!)).toBe(true);
    expect(homeKitNoteFor('inverted-row')).toMatch(/sturdy fixed bar/);
  });

});
