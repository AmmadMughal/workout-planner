/**
 * Real photographic stills, one per exercise, generated for this app and
 * stored under public/photos/<slug>.jpg. The list is the source of truth:
 * photoPathFor returns a path only for slugs that have a file, so the UI
 * never references a missing image (tested in exerciseDetail.test.ts).
 *
 * Client-safe: no node imports here — the fs check lives in the test.
 */

/** Slugs with a real photo still. Updated as photos are generated. */
export const PHOTO_SLUGS: Set<string> = new Set<string>([
  // All 37 PPL exercises (unique slugs) — photorealistic generated stills.
  'incline-dumbbell-press', 'dumbbell-bench-press', 'dumbbell-shoulder-press', 'lateral-raise',
  'cable-crossover', 'rope-pushdown', 'overhead-triceps-extension', 'pull-up', 'barbell-row',
  'wide-grip-lat-pulldown', 'seated-cable-row', 'face-pull', 'barbell-curl', 'hammer-curl',
  'barbell-squat', 'romanian-deadlift', 'bulgarian-split-squat', 'leg-extension', 'lying-leg-curl',
  'calf-raise', 'hanging-leg-raise', 'overhead-press', 'barbell-bench-press', 'cable-chest-fly',
  'dip', 'skull-crushers', 'dumbbell-row', 'close-grip-lat-pulldown', 'rear-delt-fly',
  'neutral-grip-cable-row', 'barbell-shrugs', 'incline-db-curl', 'cable-crunch', 'leg-press',
  'hip-thrust', 'walking-lunge', 'plank',
]);

export function photoPathFor(slug: string): string | null {
  return PHOTO_SLUGS.has(slug) ? `/photos/${slug}.jpg` : null;
}
