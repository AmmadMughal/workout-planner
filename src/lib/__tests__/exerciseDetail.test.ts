import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { EXERCISES } from '@/data/exercises';
import type { Muscle } from '@/data/exercises';
import { getExerciseDetail, gifPathFor, RENDERED_GIF_SLUGS } from '@/lib/exerciseDetail';
import { DIAGRAM_MUSCLES } from '@/lib/muscleDiagram';
import { PHOTO_SLUGS, photoPathFor } from '@/data/exercisePhotos';

const ROOT = path.resolve(__dirname, '../../..');

describe('exercise detail content (catalogue-derived only)', () => {
  it('overview, steps and roles come from the catalogue entry', () => {
    for (const ex of EXERCISES) {
      const d = getExerciseDetail(ex);
      expect(d.roles.target, `${ex.slug} target`).toBe(ex.primaryMuscles[0]);
      expect(d.roles.synergists, `${ex.slug} synergists`).toEqual(
        [...ex.primaryMuscles.slice(1), ...ex.secondaryMuscles].filter((m) => m !== ex.primaryMuscles[0]),
      );
      expect(d.overview, `${ex.slug} overview`).toContain(ex.name);
      expect(d.overview.toLowerCase(), `${ex.slug} overview muscle`).toContain(ex.primaryMuscles[0].toLowerCase());
      expect(d.tips, `${ex.slug} tips`).toEqual(ex.cues);
      expect(d.mistakes.map((m) => m.mistake), `${ex.slug} mistakes`).toEqual(ex.donts);
    }
  });

  it('claims no unauthored muscle roles, benefits, routine, FAQs or mistake explanations', () => {
    for (const ex of EXERCISES) {
      const d = getExerciseDetail(ex);
      expect(d.roles.dynamicStabilizers, ex.slug).toEqual([]);
      expect(d.roles.stabilizers, ex.slug).toEqual([]);
      expect(d.roles.antagonistStabilizers, ex.slug).toEqual([]);
      expect(d.benefits, ex.slug).toEqual([]);
      expect(d.faqs, ex.slug).toEqual([]);
      expect(d.routine, ex.slug).toBeNull();
      for (const m of d.mistakes) expect(m.why, ex.slug).toBe('');
    }
  });

  it('generated copy makes no medical, compound or pattern-template claims', () => {
    const banned = /compound|shoulder health|joint health|protects the lower back|safe to do (daily|often)|easy on the joints|step target|posterior chain|back width|same movement pattern|injury risk|blood pressure/i;
    for (const ex of EXERCISES) {
      const d = getExerciseDetail(ex);
      const generated = [d.overview, ...d.benefits, ...d.faqs.flatMap((f) => [f.q, f.a])].join(' ');
      expect(banned.test(generated), `${ex.slug}: ${generated}`).toBe(false);
    }
    // Isolation and machine exercises are not described as presses, rows, squats or hinges.
    const overview = (slug: string) => getExerciseDetail(EXERCISES.find((e) => e.slug === slug)!).overview;
    expect(overview('lateral-raise')).not.toMatch(/press/i);
    expect(overview('biceps-curl')).not.toMatch(/row|back/i);
    expect(overview('leg-curl')).not.toMatch(/hinge|floor/i);
    expect(overview('leg-extension')).not.toMatch(/squat/i);
    expect(overview('pallof-press')).not.toMatch(/twist|rotation/i);
    expect(overview('childs-pose')).toMatch(/mobility or stretch/);
  });

  it('steps are sequential: setup, start, cues, end, then return or other side', () => {
    for (const ex of EXERCISES) {
      const steps = getExerciseDetail(ex).steps;
      expect(steps[0], ex.slug).toBe(`Setup: ${ex.setup}`);
      expect(steps[1], ex.slug).toBe(`Starting position: ${ex.startDescription}`);
      expect(steps, ex.slug).toContain(`End position: ${ex.endDescription}`);
      for (const cue of ex.cues) expect(steps, `${ex.slug} cue`).toContain(cue);
      expect(new Set(steps).size, `${ex.slug} no repeated steps`).toBe(steps.length);
      expect(steps.filter((s) => s.startsWith('Starting position')).length, ex.slug).toBe(1);
    }
    const row = getExerciseDetail(EXERCISES.find((e) => e.slug === 'dumbbell-row')!);
    expect(row.steps.at(-1)).toMatch(/other side/);
    expect(row.roles.target).toBe('Lats');
  });

  it('related exercises share catalogue muscles, never include itself, and no GIF is published', () => {
    for (const ex of EXERCISES) {
      const rel = getExerciseDetail(ex).related;
      expect(rel.length, ex.slug).toBeLessThanOrEqual(4);
      expect(rel.map((r) => r.slug), ex.slug).not.toContain(ex.slug);
      for (const r of rel) {
        const shared = [...r.primaryMuscles, ...r.secondaryMuscles].some((m) =>
          [...ex.primaryMuscles, ...ex.secondaryMuscles].includes(m),
        );
        expect(shared, `${ex.slug} -> ${r.slug}`).toBe(true);
      }
      expect(gifPathFor(ex.slug), ex.slug).toBeNull();
    }
    expect(RENDERED_GIF_SLUGS).toEqual([]);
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

  it('the app-rendered GIFs are retired: no GIF assets are served', () => {
    // They were renders of the procedural 3D model and inherited its wrong
    // movements. Genuine video (videoCredits.test.ts) replaced them.
    const dir = path.join(ROOT, 'public/gifs');
    expect(existsSync(dir) ? readdirSync(dir) : []).toEqual([]);
  });
});
