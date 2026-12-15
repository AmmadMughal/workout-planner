import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EXERCISES, type Muscle } from '@/data/exercises';
import manifest from '@/data/muscle3dManifest.json';
import { MUSCLE_3D_COVERAGE, muscle3dPath } from '@/lib/muscle3d';

const ROOT = path.resolve(__dirname, '../../..');
const DIR = path.join(ROOT, 'public/muscles-3d');

describe('original 3D muscles-worked renders', () => {
  it('covers every Muscle value used in the catalogue, with a named 3D volume', () => {
    const used = new Set<Muscle>();
    for (const ex of EXERCISES) for (const m of [...ex.primaryMuscles, ...ex.secondaryMuscles]) used.add(m);
    for (const m of used) {
      expect(MUSCLE_3D_COVERAGE[m], m).toBeDefined();
      expect(MUSCLE_3D_COVERAGE[m].views.length, m).toBeGreaterThan(0);
      expect(MUSCLE_3D_COVERAGE[m].volume.length, m).toBeGreaterThan(5);
    }
    // No coverage entry may invent a muscle outside the union either:
    // Record<Muscle, ...> makes that a type error, and the count is pinned.
    expect(Object.keys(MUSCLE_3D_COVERAGE)).toHaveLength(19);
  });

  it('manifest matches the catalogue exactly and every front/back file is real', () => {
    expect(EXERCISES).toHaveLength(80);
    expect(manifest.map((e) => e.slug)).toEqual(EXERCISES.map((e) => e.slug));
    const files = new Set(readdirSync(DIR));
    expect(files.size).toBe(160);
    for (const [i, ex] of EXERCISES.entries()) {
      const entry = manifest[i];
      expect(entry.primary, ex.slug).toEqual(ex.primaryMuscles);
      expect(entry.secondary, ex.slug).toEqual(ex.secondaryMuscles);
      for (const view of ['front', 'back'] as const) {
        const meta = entry[view];
        expect(meta.path).toBe(muscle3dPath(ex.slug, view));
        expect(meta.width).toBe(440);
        expect(meta.height).toBe(600);
        const file = path.join(ROOT, 'public', meta.path);
        expect(existsSync(file), meta.path).toBe(true);
        const buf = readFileSync(file);
        expect(buf.length, meta.path).toBe(meta.bytes);
        expect(buf.length, meta.path).toBeGreaterThan(4000);
        expect(buf.subarray(0, 4).toString('ascii'), meta.path).toBe('RIFF');
        expect(buf.subarray(8, 12).toString('ascii'), meta.path).toBe('WEBP');
        expect(createHash('sha256').update(buf).digest('hex'), meta.path).toBe(meta.sha256);
        files.delete(path.basename(file));
      }
      // Front and back must never be the same picture.
      expect(entry.front.sha256, ex.slug).not.toBe(entry.back.sha256);
    }
    expect([...files]).toEqual([]);
  });

  it('identical muscle combinations share a render; different ones do not collide by slug', () => {
    const byCombo = new Map<string, string>();
    for (const e of manifest) {
      const key = `${[...e.primary].sort().join(',')}|${[...e.secondary].sort().join(',')}`; // order does not change colours
      const hashes = `${e.front.sha256}|${e.back.sha256}`;
      if (byCombo.has(key)) expect(byCombo.get(key), e.slug).toBe(hashes);
      else byCombo.set(key, hashes);
    }
    expect(new Set(byCombo.values()).size).toBe(byCombo.size);
  });

  it('detail page uses the 3D images, not the flat SVG, and keeps honest copy', () => {
    const page = readFileSync(path.join(ROOT, 'src/app/exercises/[slug]/page.tsx'), 'utf8');
    expect(page).toContain('Muscle3DImages');
    expect(page).not.toContain('MuscleBodyMap');
    expect(page).toContain('approximate regions, not an anatomy chart, medical reference or form reference');
    const shader = readFileSync(path.join(ROOT, 'scripts/muscle-3d-shader.glsl'), 'utf8');
    expect(shader).toContain('signed-distance');
    expect(shader).not.toMatch(/https?:\/\//);
  });
});
