import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { EXERCISES } from '@/data/exercises';
import type { Muscle } from '@/data/exercises';
import { getExerciseDetail, gifPathFor, RENDERED_GIF_SLUGS } from '@/lib/exerciseDetail';
import { DIAGRAM_MUSCLES } from '@/lib/muscleDiagram';
import { PHOTO_SLUGS, photoPathFor } from '@/data/exercisePhotos';

const ROOT = path.resolve(__dirname, '../../..');

describe('exercise detail content (FitnessProgrammer-style pages)', () => {
  it('every exercise has a target muscle, >=1 synergist, >=1 stabilizer and >=3 FAQs', () => {
    for (const ex of EXERCISES) {
      const d = getExerciseDetail(ex);
      expect(d.roles.target, `${ex.slug} target`).toBeTruthy();
      expect(d.roles.synergists.length, `${ex.slug} synergists`).toBeGreaterThanOrEqual(1);
      expect(d.roles.stabilizers.length, `${ex.slug} stabilizers`).toBeGreaterThanOrEqual(1);
      expect(d.faqs.length, `${ex.slug} faqs`).toBeGreaterThanOrEqual(3);
      expect(d.steps.length, `${ex.slug} steps`).toBeGreaterThanOrEqual(3);
      expect(d.benefits.length, `${ex.slug} benefits`).toBeGreaterThanOrEqual(3);
      expect(d.overview, `${ex.slug} overview`).toContain(ex.primaryMuscles[0]);
      expect(d.mistakes.length, `${ex.slug} mistakes`).toBe(ex.mistakes.length);
      for (const m of d.mistakes) expect(m.why.length, `${ex.slug} why`).toBeGreaterThan(10);
    }
  });

  it('muscle roles do not overlap between target, synergists and stabilizers', () => {
    for (const ex of EXERCISES) {
      const r = getExerciseDetail(ex).roles;
      const all = [r.target, ...r.synergists, ...r.dynamicStabilizers, ...r.stabilizers];
      expect(new Set(all).size, ex.slug).toBe(all.length);
    }
  });

  it('routine variants exist for every exercise', () => {
    for (const ex of EXERCISES) {
      const r = getExerciseDetail(ex).routine;
      for (const v of [r.beginner, r.hypertrophy, r.strength]) {
        expect(v.sets, `${ex.slug} sets`).toBeTruthy();
        expect(v.reps, `${ex.slug} reps`).toBeTruthy();
        expect(v.rest, `${ex.slug} rest`).toBeTruthy();
      }
    }
  });

  it('related exercises never include the exercise itself', () => {
    for (const ex of EXERCISES) {
      const rel = getExerciseDetail(ex).related;
      expect(rel.length, ex.slug).toBeLessThanOrEqual(4);
      expect(rel.map((r) => r.slug), ex.slug).not.toContain(ex.slug);
    }
  });

  it('the bent-over dumbbell row matches the reference anatomy', () => {
    const row = EXERCISES.find((e) => e.slug === 'dumbbell-row');
    expect(row).toBeDefined();
    const roles = getExerciseDetail(row!).roles;
    expect(roles.target).toBe('Lats');
    expect(roles.synergists).toContain('Biceps');
    expect(roles.stabilizers).toContain('Lower back');
    expect(roles.stabilizers).toContain('Hamstrings');
    expect(roles.antagonistStabilizers).toContain('Abs');
  });

  it('how-to steps never repeat the starting position twice', () => {
    for (const ex of EXERCISES) {
      const steps = getExerciseDetail(ex).steps;
      expect(steps.length, ex.slug).toBeGreaterThanOrEqual(3);
      const starts = steps.filter((s) => s.toLowerCase().startsWith('starting position'));
      expect(starts.length, ex.slug).toBeLessThanOrEqual(1);
    }
    const row = getExerciseDetail(EXERCISES.find((e) => e.slug === 'dumbbell-row')!);
    expect(row.steps.filter((s) => s.toLowerCase().startsWith('starting position'))).toHaveLength(1);
    expect(row.overview).toContain('Lats');
  });
});

describe('muscle diagrams (red primary / green secondary / grey rest)', () => {
  it('the diagram covers every muscle in the library', () => {
    const allMuscles = new Set<Muscle>();
    for (const ex of EXERCISES) {
      for (const m of [...ex.primaryMuscles, ...ex.secondaryMuscles]) allMuscles.add(m);
    }
    for (const m of allMuscles) {
      expect(DIAGRAM_MUSCLES, `diagram region for ${m}`).toContain(m);
    }
  });

  it('every exercise maps to a diagram region', () => {
    for (const ex of EXERCISES) {
      for (const m of ex.primaryMuscles) {
        expect(DIAGRAM_MUSCLES, `${ex.slug} primary ${m}`).toContain(m);
      }
    }
  });
});

describe('real exercise photos', () => {
  it('every listed photo file exists on disk', () => {
    for (const slug of PHOTO_SLUGS) {
      expect(existsSync(path.join(ROOT, 'public/photos', `${slug}.jpg`)), `${slug}.jpg`).toBe(true);
    }
  });

  it('photoPathFor only returns paths for listed slugs', () => {
    for (const ex of EXERCISES) {
      const p = photoPathFor(ex.slug);
      if (p) {
        expect(PHOTO_SLUGS.has(ex.slug), ex.slug).toBe(true);
        expect(existsSync(path.join(ROOT, 'public/photos', `${ex.slug}.jpg`)), ex.slug).toBe(true);
      }
    }
  });
});

describe('hero and supporting photos', () => {
  it('the hero image exists and is referenced by the landing page', () => {
    expect(existsSync(path.join(ROOT, 'public/hero.jpg')), 'public/hero.jpg').toBe(true);
    const landing = readFileSync(path.join(ROOT, 'src/app/page.tsx'), 'utf8');
    expect(landing).toContain('/hero.jpg');
    expect(landing).toContain('/gym-dumbbells.jpg');
    expect(landing).toContain('/gym-stretch.jpg');
    expect(landing).toContain('/meal-healthy.jpg');
  });

  it('every GIF referenced by the app actually exists on disk', () => {
    for (const slug of RENDERED_GIF_SLUGS) {
      expect(gifPathFor(slug), slug).toBe(`/gifs/${slug}.gif`);
      expect(existsSync(path.join(ROOT, 'public/gifs', `${slug}.gif`)), slug).toBe(true);
    }
  });
});
