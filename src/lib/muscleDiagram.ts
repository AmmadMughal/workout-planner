import type { Muscle } from '@/data/exercises';

/**
 * Muscle-region geometry for the front/back body-map diagrams (red primary /
 * green secondary / grey rest). Pure data — kept in a .ts module so unit
 * tests can assert coverage without importing JSX.
 *
 * Geometry: viewBox 0 0 120 168 per figure. Regions are defined for the
 * left side and mirrored for the right; `center` regions are drawn once.
 */
export type Region = { cx: number; cy: number; rx: number; ry: number; rotate?: number; center?: boolean };

export const FRONT: Partial<Record<Muscle, Region>> = {
  Chest: { cx: 50, cy: 44, rx: 10, ry: 8, rotate: -18 },
  'Front delts': { cx: 38, cy: 40, rx: 6, ry: 6 },
  'Side delts': { cx: 32, cy: 44, rx: 5, ry: 7 },
  Biceps: { cx: 33, cy: 62, rx: 5, ry: 9, rotate: 8 },
  Forearms: { cx: 30, cy: 84, rx: 4.5, ry: 9, rotate: 6 },
  Abs: { cx: 60, cy: 76, rx: 10, ry: 13, center: true },
  Core: { cx: 60, cy: 76, rx: 10, ry: 13, center: true },
  Quads: { cx: 50, cy: 116, rx: 7, ry: 15, rotate: -4 },
  'Hip abductors': { cx: 41, cy: 104, rx: 5, ry: 8 },
  'Hip adductors': { cx: 57, cy: 116, rx: 4, ry: 13 },
  Calves: { cx: 49, cy: 146, rx: 4, ry: 9 },
};

export const BACK: Partial<Record<Muscle, Region>> = {
  'Upper back': { cx: 60, cy: 38, rx: 14, ry: 7, center: true },
  'Rear delts': { cx: 38, cy: 40, rx: 6, ry: 6 },
  'Side delts': { cx: 32, cy: 44, rx: 5, ry: 7 },
  Lats: { cx: 50, cy: 64, rx: 9, ry: 12, rotate: -10 },
  'Mid back': { cx: 60, cy: 66, rx: 11, ry: 7, center: true },
  'Lower back': { cx: 60, cy: 84, rx: 10, ry: 6, center: true },
  Triceps: { cx: 33, cy: 62, rx: 5, ry: 9, rotate: 8 },
  Forearms: { cx: 30, cy: 84, rx: 4.5, ry: 9, rotate: 6 },
  Glutes: { cx: 51, cy: 100, rx: 8, ry: 8 },
  Hamstrings: { cx: 50, cy: 120, rx: 6.5, ry: 14, rotate: -3 },
  Calves: { cx: 49, cy: 146, rx: 4.5, ry: 9 },
};

/** Every muscle in the enum must appear in at least one view (tested). */
export const DIAGRAM_MUSCLES: Muscle[] = [
  ...new Set([...(Object.keys(FRONT) as Muscle[]), ...(Object.keys(BACK) as Muscle[])]),
];

