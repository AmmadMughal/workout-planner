import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { EXERCISES } from '@/data/exercises';
import {
  DEFENSIBLE_3D_SLUGS,
  VIDEO_CREDITS,
  VIDEO_SLUGS,
  demoDecisionFor,
  videoFor,
} from '@/data/exerciseVideos';
import { hasDefensible3D, publishableMotionSpecFor } from '@/lib/motion3d';

const ROOT = path.resolve(__dirname, '../../..');
const publicFile = (webPath: string) => path.join(ROOT, 'public', webPath);

/** Slugs whose old procedural 3D/GIF showed a different exercise (15 Dec 2026 motion audit). */
const KNOWN_WRONG_MOTION = [
  'leg-press', 'hip-thrust', 'cable-crunch', 'pull-up', 'chin-up', 'lat-pulldown',
  'wide-grip-lat-pulldown', 'close-grip-lat-pulldown', 'straight-arm-pulldown',
  'skull-crushers', 'pallof-press', 'bird-dog', 'jumping-jack', 'barbell-shrugs',
  'incline-db-curl', 'bulgarian-split-squat', 'plank', 'side-plank', 'calf-raise',
  'seated-calf-raise', 'face-pull', 'rear-delt-fly', 'cable-crossover', 'dip',
  'dumbbell-bench-press', 'incline-dumbbell-press', 'dumbbell-shoulder-press',
  'arnold-press', 'cable-lateral-raise', 'barbell-curl', 'hammer-curl', 'dead-bug',
  'glute-bridge', 'kettlebell-swing', 'goblet-squat', 'front-squat', 'hack-squat',
  'hip-adduction-machine', 'step-up', 'cat-cow', 'childs-pose', 'clamshell',
  'russian-twist', 'seated-cable-row', 'neutral-grip-cable-row', 'inverted-row',
  't-bar-row', 'single-leg-romanian-deadlift', 'good-morning', 'sumo-squat',
];

describe('genuine video provenance', () => {
  it('every clip is slug-exact, complete, same-origin and on disk at the recorded size', () => {
    const slugs = new Set(EXERCISES.map((ex) => ex.slug));
    expect(VIDEO_CREDITS.length).toBeGreaterThan(0);
    for (const video of VIDEO_CREDITS) {
      expect(slugs.has(video.slug), video.slug).toBe(true);
      for (const field of [
        'creator', 'source', 'sourcePage', 'originalUrl', 'license', 'licenseUrl',
        'accessedAt', 'accuracyNotes', 'trimNotes',
      ] as const) {
        expect(video[field].trim(), `${video.slug} ${field}`).not.toBe('');
      }
      expect(video.sourcePage, video.slug).toMatch(/^https:\/\//);
      expect(video.originalUrl, video.slug).toMatch(/^https:\/\//);
      expect(video.licenseUrl, video.slug).toMatch(/^https:\/\//);
      expect(video.accessedAt, video.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      // Accuracy notes must say why this is the named exercise, not just name it.
      expect(video.accuracyNotes.length, video.slug).toBeGreaterThan(40);
      expect(video.localPath).toBe(`/videos/${video.slug}.mp4`);
      expect(video.posterPath).toBe(`/videos/${video.slug}-poster.jpg`);
      expect(video.width, video.slug).toBeGreaterThan(0);
      expect(video.height, video.slug).toBeGreaterThan(0);
      expect(Math.max(video.width, video.height), video.slug).toBeLessThanOrEqual(1280);
      expect(video.durationSeconds, video.slug).toBeGreaterThan(0);
      expect(video.durationSeconds, video.slug).toBeLessThanOrEqual(15);
      expect(video.bytes, video.slug).toBeLessThanOrEqual(2_500_000);

      expect(existsSync(publicFile(video.localPath)), video.localPath).toBe(true);
      expect(existsSync(publicFile(video.posterPath)), video.posterPath).toBe(true);
      expect(statSync(publicFile(video.localPath)).size, video.localPath).toBe(video.bytes);
      expect(statSync(publicFile(video.posterPath)).size, video.posterPath).toBe(video.posterBytes);
      // Real MP4 container and JPEG poster, not placeholders.
      expect(readFileSync(publicFile(video.localPath)).subarray(4, 8).toString('ascii'), video.slug).toBe('ftyp');
      expect([...readFileSync(publicFile(video.posterPath)).subarray(0, 3)], video.slug).toEqual([0xff, 0xd8, 0xff]);
      expect(videoFor(video.slug)).toEqual(video);
    }
  });

  it('is sorted, with no duplicate slug, source clip or source page', () => {
    const slugs = VIDEO_CREDITS.map((v) => v.slug);
    expect(slugs).toEqual([...slugs].sort((a, b) => a.localeCompare(b)));
    expect(new Set(slugs).size).toBe(VIDEO_CREDITS.length);
    expect(new Set(VIDEO_CREDITS.map((v) => v.originalUrl)).size).toBe(VIDEO_CREDITS.length);
    expect(new Set(VIDEO_CREDITS.map((v) => v.sourcePage)).size).toBe(VIDEO_CREDITS.length);
    expect(VIDEO_SLUGS.size).toBe(VIDEO_CREDITS.length);
  });

  it('no video or poster on disk is missing from the manifest, and vice versa', () => {
    const onDisk = readdirSync(path.join(ROOT, 'public/videos')).sort();
    const inManifest = VIDEO_CREDITS.flatMap((v) => [path.basename(v.localPath), path.basename(v.posterPath)]).sort();
    expect(onDisk).toEqual(inManifest);
  });
});

describe('demo decision: video, else allowlisted 3D, else no motion', () => {
  it('the 3D allowlist is exactly the three audited slugs', () => {
    expect([...DEFENSIBLE_3D_SLUGS]).toEqual(['overhead-press', 'lateral-raise', 'biceps-curl']);
  });

  it('genuine video always wins, including over an allowlisted model', () => {
    for (const slug of DEFENSIBLE_3D_SLUGS) {
      expect(demoDecisionFor(slug, VIDEO_CREDITS[0]).kind, slug).toBe('video');
      expect(demoDecisionFor(slug, null).kind, slug).toBe('stylised-3d');
    }
    for (const video of VIDEO_CREDITS) {
      expect(demoDecisionFor(video.slug), video.slug).toEqual({ kind: 'video', video });
    }
  });

  it('known wrong mappings get no 3D and no moving demo without a clip', () => {
    for (const slug of KNOWN_WRONG_MOTION) {
      expect(hasDefensible3D(slug), slug).toBe(false);
      expect(demoDecisionFor(slug, null).kind, slug).toBe('none');
      const ex = EXERCISES.find((e) => e.slug === slug);
      if (ex) expect(publishableMotionSpecFor(slug, ex.pattern), slug).toBeNull();
    }
  });

  it('unknown and future slugs default to no motion', () => {
    for (const slug of ['no-such-exercise', 'brand-new-squat-variant', 'overhead-press-2', '']) {
      expect(videoFor(slug), slug).toBeNull();
      expect(demoDecisionFor(slug).kind, slug).toBe('none');
      expect(publishableMotionSpecFor(slug, 'Squat'), slug).toBeNull();
    }
  });

  it('across the library, 3D appears only for an allowlisted slug with no clip', () => {
    for (const ex of EXERCISES) {
      const decision = demoDecisionFor(ex.slug);
      if (decision.kind === 'stylised-3d') {
        expect(hasDefensible3D(ex.slug), ex.slug).toBe(true);
        expect(videoFor(ex.slug), ex.slug).toBeNull();
        expect(publishableMotionSpecFor(ex.slug, ex.pattern), ex.slug).not.toBeNull();
      }
      if (decision.kind === 'none') expect(videoFor(ex.slug), ex.slug).toBeNull();
    }
  });
});

describe('retired GIFs and stick figures', () => {
  it('there are no GIF assets left to serve', () => {
    const dir = path.join(ROOT, 'public/gifs');
    expect(existsSync(dir) ? readdirSync(dir) : []).toEqual([]);
    const publicFiles = readdirSync(path.join(ROOT, 'public'), { recursive: true }) as string[];
    expect(publicFiles.filter((f) => f.toLowerCase().endsWith('.gif'))).toEqual([]);
  });

  it('no exercise surface references a GIF, the stick figure, or a demo that may not exist', () => {
    const surfaces = [
      'src/components/ExerciseVideo.tsx',
      'src/components/ExerciseRow.tsx',
      'src/components/Exercise3DViewer.tsx',
      'src/app/exercises/page.tsx',
      'src/app/exercises/[slug]/page.tsx',
      'src/app/exercise-preview/page.tsx',
      'src/app/visuals/page.tsx',
      'src/app/workouts/[id]/page.tsx',
      'src/app/credits/page.tsx',
    ];
    for (const file of surfaces) {
      const source = readFileSync(path.join(ROOT, file), 'utf8');
      expect(source, file).not.toContain('gifPathFor');
      expect(source, file).not.toContain('/gifs/');
      expect(source, file).not.toContain('.gif');
      expect(source, file).not.toContain('ExerciseFigure');
      expect(source, file).not.toContain('Watch demo');
      expect(source, file).not.toContain('Watch 3D');
      expect(source, file).not.toContain('3D demo');
    }
  });
});
