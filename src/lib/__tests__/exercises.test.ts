import { describe, expect, it } from 'vitest';
import { EXERCISES, getExercise } from '@/data/exercises';
import { getTemplate } from '@/data/templates';
import {
  ANIMATION_VARIANTS,
  motionSpecFor,
  motionVariantFor,
  poseFor,
  PHASE_END,
  PHASE_START,
} from '@/lib/motion3d';

describe('exercise do/don\'t guidance', () => {
  it('has exactly 80 exercises', () => {
    expect(EXERCISES).toHaveLength(80);
  });

  it('every exercise has at least 3 dos and at least 3 don\'ts', () => {
    for (const ex of EXERCISES) {
      expect(ex.dos.length, `${ex.slug} dos`).toBeGreaterThanOrEqual(3);
      expect(ex.donts.length, `${ex.slug} donts`).toBeGreaterThanOrEqual(3);
    }
  });

  it('every exercise has 4 dos and 4 don\'ts with no duplicates', () => {
    for (const ex of EXERCISES) {
      expect(ex.dos, `${ex.slug} dos`).toHaveLength(4);
      expect(ex.donts, `${ex.slug} donts`).toHaveLength(4);
      expect(new Set(ex.dos).size, `${ex.slug} dos unique`).toBe(4);
      expect(new Set(ex.donts).size, `${ex.slug} donts unique`).toBe(4);
    }
  });

  it('every don\'t starts with "Don\'t" and uses a base verb, not a gerund', () => {
    const gerunds = new Set([
      'bouncing', 'letting', 'swinging', 'rounding', 'arching', 'using', 'setting',
      'leaning', 'bending', 'rolling', 'pulling', 'forcing', 'squatting', 'shrugging',
      'rotating', 'pushing', 'moving', 'making', 'lifting', 'landing', 'holding',
      'dropping', 'flaring', 'gripping', 'hinging', 'locking', 'lowering', 'piking',
      'placing', 'rushing', 'standing', 'staring', 'taking', 'walking',
    ]);
    for (const ex of EXERCISES) {
      for (const d of ex.donts) {
        expect(d.startsWith("Don't "), `${ex.slug}: ${d}`).toBe(true);
        const firstWord = d.slice("Don't ".length).split(' ')[0].toLowerCase();
        expect(gerunds.has(firstWord), `${ex.slug}: ${d}`).toBe(false);
      }
    }
  });

  it('dos and don\'ts do not overlap', () => {
    for (const ex of EXERCISES) {
      for (const d of ex.dos) {
        expect(ex.donts).not.toContain(d);
      }
    }
  });
});

describe('3D motion variants', () => {
  it('every exercise maps to a known animation variant', () => {
    for (const ex of EXERCISES) {
      const variant = motionVariantFor(ex.slug, ex.pattern);
      expect(ANIMATION_VARIANTS, ex.slug).toContain(variant);
    }
  });

  it('every exercise has a valid motion spec with a positive tempo', () => {
    for (const ex of EXERCISES) {
      const spec = motionSpecFor(ex.slug, ex.pattern);
      expect(spec.tempoSeconds).toBeGreaterThan(0);
      expect(['standing', 'lying-back', 'prone', 'seated', 'hanging']).toContain(spec.orientation);
      expect(['none', 'dumbbell', 'barbell', 'kettlebell', 'bench', 'bar']).toContain(spec.prop);
    }
  });

  it('no exercise silently falls back to the generic variant', () => {
    const generic = EXERCISES.filter((ex) => motionVariantFor(ex.slug, ex.pattern) === 'generic');
    expect(generic.map((g) => g.slug)).toEqual([]);
  });

  it('per-exercise props match the real equipment', () => {
    // A back squat carries a barbell across the shoulders; a leg press has no hand prop.
    expect(motionSpecFor('barbell-squat', 'Legs').prop).toBe('barbell');
    expect(motionSpecFor('leg-press', 'Legs').prop).toBe('none');
    expect(motionSpecFor('dumbbell-row', 'Back').prop).toBe('dumbbell');
  });

  it('has the canonical 6-day PPL template matching the reference', () => {
    const ppl = getTemplate('ppl-6d');
    expect(ppl).toBeDefined();
    expect(ppl!.sessions).toHaveLength(6);
    expect(ppl!.sessions.map((s) => s.exercises.length)).toEqual([7, 7, 7, 7, 7, 6]);
    expect(ppl!.durationMin).toBe(65);
    expect(ppl!.sessions[0].label).toContain('Push A');
    // Every referenced exercise exists in the library, with sane rest times.
    for (const day of ppl!.sessions) {
      for (const pe of day.exercises) {
        expect(getExercise(pe.exerciseSlug), pe.exerciseSlug).toBeDefined();
        expect(pe.restSeconds).toBeGreaterThanOrEqual(60);
        expect(pe.restSeconds).toBeLessThanOrEqual(180);
      }
    }
  });

  it('poseFor returns finite joint angles for every variant at every phase', () => {
    for (const variant of ANIMATION_VARIANTS) {
      for (const phase of [0, 0.125, 0.25, 0.5, 0.75, 0.999]) {
        const pose = poseFor(variant, phase);
        for (const [key, value] of Object.entries(pose)) {
          expect(Number.isFinite(value), `${variant} phase ${phase} ${key}`).toBe(true);
          expect(Math.abs(value), `${variant} phase ${phase} ${key}`).toBeLessThan(Math.PI * 1.2);
        }
      }
    }
  });

  it('start and end poses differ for rep-based variants', () => {
    const repVariants = ['squat', 'hinge', 'bench-press', 'overhead-press', 'curl', 'lunge', 'dip', 'fly', 'vertical-pull', 'horizontal-pull'] as const;
    for (const variant of repVariants) {
      const start = poseFor(variant, PHASE_START);
      const end = poseFor(variant, PHASE_END);
      const diff = Object.entries(start).reduce(
        (sum, [key, value]) => sum + Math.abs(value - (end as Record<string, number>)[key]),
        0,
      );
      expect(diff, `${variant} start/end differ`).toBeGreaterThan(0.5);
    }
  });

  it('the loop returns to the start pose after one full cycle', () => {
    for (const variant of ANIMATION_VARIANTS) {
      const a = poseFor(variant, 0);
      const b = poseFor(variant, 1);
      for (const key of Object.keys(a) as (keyof typeof a)[]) {
        expect(b[key]).toBeCloseTo(a[key], 9);
      }
    }
  });
});
