import credits from './videoCredits.json';
import { hasDefensible3D } from '@/lib/motion3d';

export { DEFENSIBLE_3D_SLUGS, hasDefensible3D } from '@/lib/motion3d';

/**
 * Genuine camera video only. videoCredits.json is the source of truth: a clip
 * is displayed only when it has a complete provenance, licence and accuracy
 * record for that exact slug. Files are same-origin (public/videos), muted
 * (no audio track) and paired with a poster still. A close variant is not a
 * match — if there is no record, there is no video.
 */
export interface VideoCredit {
  slug: string;
  creator: string;
  source: string;
  sourcePage: string;
  originalUrl: string;
  license: string;
  licenseUrl: string;
  accessedAt: string;
  /** Why this clip is the named exercise: equipment, orientation, variant. */
  accuracyNotes: string;
  /** Same-origin web path, e.g. /videos/barbell-squat.mp4 */
  localPath: string;
  posterPath: string;
  durationSeconds: number;
  width: number;
  height: number;
  bytes: number;
  posterBytes: number;
  trimNotes: string;
}

const REQUIRED_STRINGS = [
  'slug', 'creator', 'source', 'sourcePage', 'originalUrl', 'license',
  'licenseUrl', 'accessedAt', 'accuracyNotes', 'localPath', 'posterPath', 'trimNotes',
] as const;

function isComplete(video: VideoCredit): boolean {
  return (
    REQUIRED_STRINGS.every((field) => typeof video[field] === 'string' && video[field].trim() !== '') &&
    video.localPath.startsWith('/videos/') &&
    video.posterPath.startsWith('/videos/') &&
    video.width > 0 &&
    video.height > 0 &&
    video.durationSeconds > 0 &&
    video.bytes > 0 &&
    video.posterBytes > 0
  );
}

/** Every credited clip, sorted by slug (the JSON is kept sorted; sort again so display never depends on file order). */
export const VIDEO_CREDITS: VideoCredit[] = [...(credits as VideoCredit[])].sort((a, b) =>
  a.slug.localeCompare(b.slug),
);

const EXERCISE_VIDEOS = new Map(
  VIDEO_CREDITS.filter(isComplete).map((video) => [video.slug, video]),
);

export const VIDEO_SLUGS: Set<string> = new Set(EXERCISE_VIDEOS.keys());

export function videoFor(slug: string): VideoCredit | null {
  return EXERCISE_VIDEOS.get(slug) ?? null;
}

/**
 * The one demo decision every surface uses:
 *
 * 1. `video` — a genuine, licensed, slug-exact clip exists. It wins outright;
 *    the 3D model is never shown alongside it as if equally authoritative.
 * 2. `stylised-3d` — no clip, and the slug is one of the three audited
 *    DEFENSIBLE_3D_SLUGS. Labelled as a computer model, not footage.
 * 3. `none` — no moving demo. Show an accurate photograph if there is one,
 *    the written start/finish positions and the muscle diagram, and no
 *    "Watch demo" call to action.
 *
 * Unknown and future slugs default to `none`. There are no GIFs: the old
 * app-rendered GIFs duplicated the 3D model, errors included, and were removed.
 */
export type DemoDecision =
  | { kind: 'video'; video: VideoCredit }
  | { kind: 'stylised-3d' }
  | { kind: 'none' };

export function demoDecisionFor(slug: string, video: VideoCredit | null = videoFor(slug)): DemoDecision {
  if (video) return { kind: 'video', video };
  if (hasDefensible3D(slug)) return { kind: 'stylised-3d' };
  return { kind: 'none' };
}
