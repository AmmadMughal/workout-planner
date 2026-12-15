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

describe('catalogue content accuracy', () => {
  const bySlug = (slug: string) => EXERCISES.find((e) => e.slug === slug)!;
  const copy = (slug: string) => {
    const e = bySlug(slug);
    return [e.name, ...e.cues, ...e.dos, ...e.donts, ...e.mistakes, e.setup ?? '', e.startDescription, e.endDescription].join(' ');
  };

  it('no pattern boilerplate contradicts the named exercise', () => {
    // Isolation / machine / anti-rotation / stretch copy must not inherit
    // press, row, squat, hinge or chin-over-bar template lines.
    const cases: [string[], RegExp][] = [
      [['lateral-raise', 'cable-lateral-raise', 'dip', 'triceps-pushdown', 'rope-pushdown'], /press the weight straight overhead|help the press/i],
      [['lat-pulldown', 'wide-grip-lat-pulldown', 'close-grip-lat-pulldown', 'straight-arm-pulldown', 'dead-hang'], /chin over the bar/i],
      [['biceps-curl', 'hammer-curl', 'barbell-curl', 'incline-db-curl', 'barbell-shrugs'], /pull your elbows back|squeeze your shoulder blades/i],
      [['leg-extension', 'hip-adduction-machine', 'seated-calf-raise', 'calf-raise'], /knees tracking over your toes|knees cave|whole foot, not just your toes/i],
      [['hip-thrust', 'glute-bridge', 'leg-curl', 'lying-leg-curl', 'kettlebell-swing'], /push your hips back and keep a flat back|weight close to your body through the whole rep/i],
      [['push-up', 'cable-chest-fly', 'cable-crossover'], /bounce the weight off your chest|lower the weight slowly for 2 to 3 seconds/i],
      [['pallof-press'], /move from your torso|control the twist/i],
      [['side-lying-leg-raise', 'clamshell'], /ease deeper|bounce into a stretch/i],
      [['jumping-jack'], /sprint/i],
      [['dead-hang'], /pull your elbows/i],
    ];
    for (const [slugs, banned] of cases) {
      for (const slug of slugs) expect(banned.test(copy(slug)), `${slug} boilerplate`).toBe(false);
    }
    // The old shared templates are gone from the whole catalogue.
    for (const ex of EXERCISES) {
      const all = [...ex.dos, ...ex.donts].join(' ');
      expect(all, ex.slug).not.toMatch(/Press the weight straight overhead, not forward|Lower the weight slowly for 2 to 3 seconds|Don't bounce the weight off your chest|Brace your core as if someone is about to poke/);
      expect(ex.dos.filter((d) => ex.cues.includes(d)), `${ex.slug} dos repeat cues`).toEqual([]);
      expect(ex.setup, `${ex.slug} setup`).toBeTruthy();
    }
  });

  it('names, ambiguity, equipment and load basis are exact', () => {
    expect(bySlug('childs-pose').name).toBe("Child's Pose");
    expect(bySlug('world-greatest-stretch').name).toBe("World's Greatest Stretch");
    expect(bySlug('skull-crushers').name).toBe('Skull Crusher');
    expect(bySlug('barbell-shrugs').name).toBe('Barbell Shrug');
    expect(bySlug('biceps-curl').name).toBe('Dumbbell Biceps Curl');
    expect(bySlug('lateral-raise').name).toBe('Dumbbell Lateral Raise');
    expect(bySlug('calf-raise').name).toBe('Standing Calf Raise');
    expect(bySlug('overhead-press').name).toBe('Barbell Overhead Press');
    expect(bySlug('triceps-pushdown').name).toBe('Straight-Bar Triceps Pushdown');
    expect(bySlug('farmer-carry').aliases).toContain("Farmer's walk");
    // leg-curl is the seated machine (the accepted video); lying is its own entry.
    expect(bySlug('leg-curl').name).toBe('Seated Leg Curl');
    expect(copy('leg-curl')).toMatch(/seated/i);
    expect(copy('leg-curl')).not.toMatch(/lying|face down/i);
    expect(bySlug('leg-curl').aliases.join(' ')).not.toMatch(/lying/i);
    expect(bySlug('dip').equipment).toEqual(['Parallel bars']);
    expect(bySlug('inverted-row').equipment).toEqual(['Fixed bar']);
    expect(bySlug('rear-delt-fly').equipment).not.toContain('Bench');
    expect(bySlug('step-up').equipment).toContain('Step or box');
    expect(bySlug('overhead-triceps-extension').loadBasis).toBe('total');
    expect(bySlug('cable-chest-fly').loadBasis).toBe('per-hand');
    expect(bySlug('romanian-deadlift').aliases.join(' ')).not.toMatch(/stiff-leg/i);
    expect(bySlug('hanging-leg-raise').aliases).toEqual([]);
    expect(bySlug('sumo-squat').primaryMuscles[0]).toBe('Quads');
    expect(bySlug('deadlift').primaryMuscles).not.toContain('Lower back');
    expect(bySlug('standing-quad-stretch').secondaryMuscles).toEqual([]);
  });

  it('slugs, patterns and tracking modes are unchanged for stored data', () => {
    expect(EXERCISES.map((e) => e.slug)).toContain('leg-curl');
    expect(new Set(EXERCISES.map((e) => e.slug)).size).toBe(80);
    for (const ex of EXERCISES) {
      for (const alt of ex.alternatives) expect(getExercise(alt), `${ex.slug} -> ${alt}`).toBeDefined();
      expect(ex.alternatives, ex.slug).not.toContain(ex.slug);
    }
    // Obvious non-substitutes are no longer listed as alternatives.
    expect(bySlug('triceps-pushdown').alternatives).not.toContain('dumbbell-shoulder-press');
    expect(bySlug('calf-raise').alternatives).toEqual(['seated-calf-raise']);
    expect(bySlug('biceps-curl').alternatives).not.toContain('dumbbell-row');
    expect(bySlug('overhead-press').alternatives).not.toContain('lateral-raise');
    expect(bySlug('arm-circle').alternatives).not.toContain('jumping-jack');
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
