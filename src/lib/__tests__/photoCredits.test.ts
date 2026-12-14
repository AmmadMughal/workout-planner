import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { EXERCISES } from '@/data/exercises';
import { PHOTO_CREDITS, PHOTO_SLUGS } from '@/data/exercisePhotos';

const ROOT = path.resolve(__dirname, '../../..');

describe('genuine photo provenance', () => {
  it('every displayed genuine photo exists with complete provenance', () => {
    const slugs = new Set(EXERCISES.map((exercise) => exercise.slug));
    for (const photo of PHOTO_CREDITS) {
      expect(existsSync(path.join(ROOT, 'public', photo.localPath)), photo.localPath).toBe(true);
      for (const field of ['photographer', 'source', 'sourcePage', 'originalImageUrl', 'licence', 'licenceUrl', 'accessed', 'alt', 'notes'] as const) {
        expect(photo[field].trim(), `${photo.localPath} ${field}`).not.toBe('');
      }
      expect(photo.sourcePage).toMatch(/^https:\/\//);
      expect(photo.originalImageUrl).toMatch(/^https:\/\//);
      expect(photo.licenceUrl).toMatch(/^https:\/\//);
      expect(photo.accessed).toBe('2026-12-15');
      if (photo.kind === 'exercise') expect(slugs.has(photo.slugOrSection), photo.slugOrSection).toBe(true);
      const bytes = readFileSync(path.join(ROOT, 'public', photo.localPath));
      expect([...bytes.subarray(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    }
  });

  it('no JPEG in public is missing from the manifest, and no source is reused', () => {
    const onDisk = [
      ...readdirSync(path.join(ROOT, 'public')).filter((f) => f.endsWith('.jpg')).map((f) => `/${f}`),
      ...readdirSync(path.join(ROOT, 'public/photos')).filter((f) => f.endsWith('.jpg')).map((f) => `/photos/${f}`),
    ].sort();
    expect(PHOTO_CREDITS.map((photo) => photo.localPath).sort()).toEqual(onDisk);
    expect(new Set(PHOTO_CREDITS.map((photo) => photo.originalImageUrl)).size).toBe(PHOTO_CREDITS.length);
    expect(PHOTO_SLUGS.size).toBe(PHOTO_CREDITS.filter((photo) => photo.kind === 'exercise').length);
  });
});
