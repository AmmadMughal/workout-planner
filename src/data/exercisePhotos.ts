import credits from './photoCredits.json';

/**
 * Genuine camera photographs only. photoCredits.json is the source of truth:
 * an exercise photo is displayed only when it has a complete provenance and
 * licence record. Exercises without an accurately matching licensed photo
 * fall back to the GIF, live 3D demo, or muscle diagram.
 */
export interface PhotoCredit {
  localPath: string;
  kind: 'section' | 'exercise';
  slugOrSection: string;
  photographer: string;
  source: string;
  sourcePage: string;
  originalImageUrl: string;
  licence: string;
  licenceUrl: string;
  accessed: string;
  alt: string;
  notes: string;
}

export const PHOTO_CREDITS = credits as PhotoCredit[];
const EXERCISE_PHOTOS = new Map(
  PHOTO_CREDITS.filter((photo) => photo.kind === 'exercise').map((photo) => [photo.slugOrSection, photo]),
);

export const PHOTO_SLUGS: Set<string> = new Set(EXERCISE_PHOTOS.keys());

export function photoPathFor(slug: string): string | null {
  return EXERCISE_PHOTOS.get(slug)?.localPath ?? null;
}

export function photoAltFor(slug: string): string | null {
  return EXERCISE_PHOTOS.get(slug)?.alt ?? null;
}
