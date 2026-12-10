import type { PlanDay, PlanDayExercise, PlanTemplate } from '@/lib/types';
import { uid } from '@/lib/domain';

function ex(
  exerciseSlug: string,
  workingSets: number,
  repsMin: number,
  repsMax: number,
  restSeconds: number,
  opts: Partial<PlanDayExercise> = {},
): PlanDayExercise {
  return {
    id: uid(),
    exerciseSlug,
    warmupSets: 1,
    workingSets,
    repsMin,
    repsMax,
    restSeconds,
    required: true,
    ...opts,
  };
}

function day(label: string, exercises: PlanDayExercise[]): PlanDay {
  return { id: uid(), label, exercises };
}

const REVIEWER = 'Workout Planner content review · 2026-12-01';

export const TEMPLATES: PlanTemplate[] = [
  {
    id: 'ppl-6d',
    name: 'Push / Pull / Legs — 6 days (A/B)',
    shortName: 'PPL 6-day',
    description:
      'The reference schedule: Push, Pull and Legs, each twice a week with A and B variations. Saturday–Thursday training with Friday rest is the example week, but the days are fully yours — turn any day on or off and the sessions spread across the days you choose.',
    minDays: 3,
    maxDays: 6,
    adaptive: true,
    experience: ['Intermediate', 'Advanced'],
    goalTags: ['Muscle gain', 'Strength'],
    equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bench', 'Pull-up bar'],
    durationMin: 60,
    version: '1.0',
    reviewer: REVIEWER,
    sessions: [
      day('Push A', [
        ex('barbell-bench-press', 3, 8, 12, 150, { loadKg: 60, loadBasis: 'total' }),
        ex('incline-dumbbell-press', 3, 8, 12, 120, { loadKg: 20, loadBasis: 'per-hand' }),
        ex('overhead-press', 3, 8, 12, 120, { loadKg: 30, loadBasis: 'total' }),
        ex('lateral-raise', 3, 12, 15, 90, { loadKg: 8, loadBasis: 'per-hand' }),
        ex('triceps-pushdown', 3, 10, 15, 90, { loadKg: 25, loadBasis: 'total' }),
      ]),
      day('Pull A', [
        ex('pull-up', 3, 6, 10, 150, { loadBasis: 'assistance' }),
        ex('barbell-row', 3, 8, 12, 120, { loadKg: 50, loadBasis: 'total' }),
        ex('lat-pulldown', 3, 10, 12, 120, { loadKg: 45, loadBasis: 'total' }),
        ex('seated-cable-row', 3, 10, 12, 90, { loadKg: 40, loadBasis: 'total' }),
        ex('biceps-curl', 3, 10, 15, 90, { loadKg: 12, loadBasis: 'per-hand' }),
      ]),
      day('Legs A', [
        ex('barbell-squat', 3, 6, 10, 180, { loadKg: 60, loadBasis: 'total' }),
        ex('romanian-deadlift', 3, 8, 12, 150, { loadKg: 50, loadBasis: 'total' }),
        ex('leg-press', 3, 10, 15, 120, { loadKg: 100, loadBasis: 'total' }),
        ex('leg-curl', 3, 10, 15, 90, { loadKg: 30, loadBasis: 'total' }),
        ex('calf-raise', 4, 12, 20, 60, { loadKg: 40, loadBasis: 'total' }),
      ]),
      day('Push B', [
        ex('dumbbell-bench-press', 3, 8, 12, 150, { loadKg: 20, loadBasis: 'per-hand' }),
        ex('dumbbell-shoulder-press', 3, 8, 12, 120, { loadKg: 16, loadBasis: 'per-hand' }),
        ex('push-up', 3, 10, 20, 90, { loadBasis: 'bodyweight' }),
        ex('rear-delt-fly', 3, 12, 15, 90, { loadKg: 7, loadBasis: 'per-hand' }),
        ex('overhead-triceps-extension', 3, 10, 15, 90, { loadKg: 12, loadBasis: 'per-hand' }),
      ]),
      day('Pull B', [
        ex('lat-pulldown', 3, 8, 12, 120, { loadKg: 50, loadBasis: 'total' }),
        ex('dumbbell-row', 3, 8, 12, 90, { loadKg: 22, loadBasis: 'per-hand' }),
        ex('face-pull', 3, 12, 15, 90, { loadKg: 20, loadBasis: 'total' }),
        ex('hammer-curl', 3, 10, 15, 90, { loadKg: 10, loadBasis: 'per-hand' }),
        ex('dead-bug', 3, 10, 15, 60, { loadBasis: 'bodyweight' }),
      ]),
      day('Legs B', [
        ex('goblet-squat', 3, 10, 15, 120, { loadKg: 16, loadBasis: 'total' }),
        ex('hip-thrust', 3, 8, 12, 150, { loadKg: 60, loadBasis: 'total' }),
        ex('walking-lunge', 3, 10, 12, 120, { loadKg: 10, loadBasis: 'per-hand' }),
        ex('leg-extension', 3, 12, 15, 90, { loadKg: 35, loadBasis: 'total' }),
        ex('plank', 3, 30, 60, 60, { durationSeconds: 45, loadBasis: 'bodyweight' }),
      ]),
    ],
  },
  {
    id: 'ppl-3d',
    name: 'Push / Pull / Legs — 3 days',
    shortName: 'PPL 3-day',
    description:
      'Each category once a week. A good fit when you have three training days — the same Push, Pull and Legs sessions spread across whichever three days you turn on.',
    minDays: 3,
    maxDays: 3,
    adaptive: false,
    experience: ['Beginner', 'Intermediate'],
    goalTags: ['Muscle gain', 'General fitness'],
    equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bench', 'Pull-up bar'],
    durationMin: 60,
    version: '1.0',
    reviewer: REVIEWER,
    sessions: [
      day('Push', [
        ex('barbell-bench-press', 3, 8, 12, 150, { loadKg: 50, loadBasis: 'total' }),
        ex('incline-dumbbell-press', 3, 8, 12, 120, { loadKg: 18, loadBasis: 'per-hand' }),
        ex('overhead-press', 3, 8, 12, 120, { loadKg: 25, loadBasis: 'total' }),
        ex('lateral-raise', 3, 12, 15, 90, { loadKg: 7, loadBasis: 'per-hand' }),
        ex('triceps-pushdown', 3, 10, 15, 90, { loadKg: 20, loadBasis: 'total' }),
      ]),
      day('Pull', [
        ex('lat-pulldown', 3, 8, 12, 120, { loadKg: 40, loadBasis: 'total' }),
        ex('barbell-row', 3, 8, 12, 120, { loadKg: 45, loadBasis: 'total' }),
        ex('seated-cable-row', 3, 10, 12, 90, { loadKg: 35, loadBasis: 'total' }),
        ex('face-pull', 3, 12, 15, 90, { loadKg: 15, loadBasis: 'total' }),
        ex('biceps-curl', 3, 10, 15, 90, { loadKg: 10, loadBasis: 'per-hand' }),
      ]),
      day('Legs', [
        ex('barbell-squat', 3, 6, 10, 180, { loadKg: 50, loadBasis: 'total' }),
        ex('romanian-deadlift', 3, 8, 12, 150, { loadKg: 40, loadBasis: 'total' }),
        ex('leg-press', 3, 10, 15, 120, { loadKg: 80, loadBasis: 'total' }),
        ex('leg-curl', 3, 10, 15, 90, { loadKg: 25, loadBasis: 'total' }),
        ex('calf-raise', 3, 12, 20, 60, { loadKg: 30, loadBasis: 'total' }),
      ]),
    ],
  },
  {
    id: 'full-body',
    name: 'Full Body — 2–3 days',
    shortName: 'Full Body',
    description:
      'Whole-body movement coverage in every session. Best for beginners and busy weeks — two or three days is enough, and a home / no-equipment version is included in the alternatives.',
    minDays: 2,
    maxDays: 3,
    adaptive: true,
    experience: ['Beginner', 'Intermediate'],
    goalTags: ['General fitness', 'Strength', 'Consistency'],
    equipment: ['Dumbbell', 'Barbell', 'Bench', 'Cable'],
    durationMin: 45,
    version: '1.0',
    reviewer: REVIEWER,
    sessions: [
      day('Full Body A', [
        ex('goblet-squat', 3, 8, 12, 120, { loadKg: 14, loadBasis: 'total' }),
        ex('dumbbell-bench-press', 3, 8, 12, 120, { loadKg: 16, loadBasis: 'per-hand' }),
        ex('dumbbell-row', 3, 8, 12, 90, { loadKg: 18, loadBasis: 'per-hand' }),
        ex('romanian-deadlift', 3, 8, 12, 120, { loadKg: 40, loadBasis: 'total' }),
        ex('plank', 3, 30, 60, 60, { durationSeconds: 40, loadBasis: 'bodyweight' }),
      ]),
      day('Full Body B', [
        ex('barbell-squat', 3, 6, 10, 150, { loadKg: 40, loadBasis: 'total' }),
        ex('overhead-press', 3, 8, 12, 120, { loadKg: 20, loadBasis: 'total' }),
        ex('lat-pulldown', 3, 8, 12, 120, { loadKg: 35, loadBasis: 'total' }),
        ex('hip-thrust', 3, 8, 12, 120, { loadKg: 40, loadBasis: 'total' }),
        ex('dead-bug', 3, 10, 15, 60, { loadBasis: 'bodyweight' }),
      ]),
      day('Full Body C', [
        ex('walking-lunge', 3, 10, 12, 120, { loadKg: 8, loadBasis: 'per-hand' }),
        ex('incline-dumbbell-press', 3, 8, 12, 120, { loadKg: 14, loadBasis: 'per-hand' }),
        ex('seated-cable-row', 3, 10, 12, 90, { loadKg: 30, loadBasis: 'total' }),
        ex('leg-curl', 3, 10, 15, 90, { loadKg: 20, loadBasis: 'total' }),
        ex('cable-crunch', 3, 12, 15, 60, { loadKg: 20, loadBasis: 'total' }),
      ]),
    ],
  },
  {
    id: 'upper-lower',
    name: 'Upper / Lower — 4 days',
    shortName: 'Upper/Lower',
    description:
      'Two upper and two lower sessions a week. Needs four training days turned on — if you have fewer, Full Body or PPL 3-day will fit better.',
    minDays: 4,
    maxDays: 4,
    adaptive: false,
    experience: ['Intermediate'],
    goalTags: ['Muscle gain', 'Strength'],
    equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bench', 'Pull-up bar'],
    durationMin: 55,
    version: '1.0',
    reviewer: REVIEWER,
    sessions: [
      day('Upper A', [
        ex('barbell-bench-press', 3, 8, 12, 150, { loadKg: 55, loadBasis: 'total' }),
        ex('barbell-row', 3, 8, 12, 120, { loadKg: 50, loadBasis: 'total' }),
        ex('dumbbell-shoulder-press', 3, 8, 12, 120, { loadKg: 14, loadBasis: 'per-hand' }),
        ex('lat-pulldown', 3, 10, 12, 90, { loadKg: 40, loadBasis: 'total' }),
        ex('triceps-pushdown', 3, 10, 15, 90, { loadKg: 20, loadBasis: 'total' }),
      ]),
      day('Lower A', [
        ex('barbell-squat', 3, 6, 10, 180, { loadKg: 55, loadBasis: 'total' }),
        ex('romanian-deadlift', 3, 8, 12, 150, { loadKg: 45, loadBasis: 'total' }),
        ex('leg-press', 3, 10, 15, 120, { loadKg: 90, loadBasis: 'total' }),
        ex('calf-raise', 4, 12, 20, 60, { loadKg: 35, loadBasis: 'total' }),
      ]),
      day('Upper B', [
        ex('incline-dumbbell-press', 3, 8, 12, 120, { loadKg: 18, loadBasis: 'per-hand' }),
        ex('pull-up', 3, 6, 10, 150, { loadBasis: 'assistance' }),
        ex('dumbbell-row', 3, 8, 12, 90, { loadKg: 20, loadBasis: 'per-hand' }),
        ex('lateral-raise', 3, 12, 15, 90, { loadKg: 7, loadBasis: 'per-hand' }),
        ex('biceps-curl', 3, 10, 15, 90, { loadKg: 11, loadBasis: 'per-hand' }),
      ]),
      day('Lower B', [
        ex('deadlift', 3, 5, 8, 180, { loadKg: 70, loadBasis: 'total' }),
        ex('bulgarian-split-squat', 3, 8, 12, 120, { loadKg: 10, loadBasis: 'per-hand' }),
        ex('leg-curl', 3, 10, 15, 90, { loadKg: 25, loadBasis: 'total' }),
        ex('leg-extension', 3, 12, 15, 90, { loadKg: 30, loadBasis: 'total' }),
        ex('hanging-leg-raise', 3, 8, 12, 90, { loadBasis: 'bodyweight' }),
      ]),
    ],
  },
  {
    id: 'muscle-split',
    name: 'Muscle-Group Split — 3–5 days',
    shortName: 'Muscle split',
    description:
      'One focus per day: chest, back, legs, shoulders and arms. Editable days — swap a focus or drop a day and the split re-balances across the days you keep on.',
    minDays: 3,
    maxDays: 5,
    adaptive: true,
    experience: ['Intermediate', 'Advanced'],
    goalTags: ['Muscle gain'],
    equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bench'],
    durationMin: 55,
    version: '1.0',
    reviewer: REVIEWER,
    sessions: [
      day('Chest & Triceps', [
        ex('barbell-bench-press', 3, 8, 12, 150, { loadKg: 55, loadBasis: 'total' }),
        ex('incline-dumbbell-press', 3, 8, 12, 120, { loadKg: 18, loadBasis: 'per-hand' }),
        ex('push-up', 3, 10, 20, 90, { loadBasis: 'bodyweight' }),
        ex('triceps-pushdown', 3, 10, 15, 90, { loadKg: 22, loadBasis: 'total' }),
        ex('overhead-triceps-extension', 3, 10, 15, 90, { loadKg: 11, loadBasis: 'per-hand' }),
      ]),
      day('Back & Biceps', [
        ex('pull-up', 3, 6, 10, 150, { loadBasis: 'assistance' }),
        ex('barbell-row', 3, 8, 12, 120, { loadKg: 50, loadBasis: 'total' }),
        ex('lat-pulldown', 3, 10, 12, 120, { loadKg: 42, loadBasis: 'total' }),
        ex('biceps-curl', 3, 10, 15, 90, { loadKg: 11, loadBasis: 'per-hand' }),
        ex('hammer-curl', 3, 10, 15, 90, { loadKg: 9, loadBasis: 'per-hand' }),
      ]),
      day('Legs', [
        ex('barbell-squat', 3, 6, 10, 180, { loadKg: 55, loadBasis: 'total' }),
        ex('leg-press', 3, 10, 15, 120, { loadKg: 90, loadBasis: 'total' }),
        ex('leg-curl', 3, 10, 15, 90, { loadKg: 28, loadBasis: 'total' }),
        ex('leg-extension', 3, 12, 15, 90, { loadKg: 32, loadBasis: 'total' }),
        ex('calf-raise', 4, 12, 20, 60, { loadKg: 35, loadBasis: 'total' }),
      ]),
      day('Shoulders & Arms', [
        ex('overhead-press', 3, 8, 12, 120, { loadKg: 28, loadBasis: 'total' }),
        ex('lateral-raise', 4, 12, 15, 90, { loadKg: 7, loadBasis: 'per-hand' }),
        ex('rear-delt-fly', 3, 12, 15, 90, { loadKg: 6, loadBasis: 'per-hand' }),
        ex('face-pull', 3, 12, 15, 90, { loadKg: 18, loadBasis: 'total' }),
        ex('biceps-curl', 3, 10, 15, 90, { loadKg: 10, loadBasis: 'per-hand' }),
      ]),
      day('Core & Conditioning', [
        ex('plank', 3, 30, 60, 60, { durationSeconds: 45, loadBasis: 'bodyweight' }),
        ex('cable-crunch', 3, 12, 15, 60, { loadKg: 22, loadBasis: 'total' }),
        ex('hanging-leg-raise', 3, 8, 12, 90, { loadBasis: 'bodyweight' }),
        ex('farmer-carry', 3, 30, 60, 90, { durationSeconds: 40, loadKg: 20, loadBasis: 'per-hand' }),
        ex('treadmill-walk', 1, 10, 20, 0, { durationSeconds: 600, loadBasis: 'bodyweight' }),
      ]),
    ],
  },
  {
    id: 'home-bodyweight',
    name: 'Home Bodyweight — 2–3 days',
    shortName: 'Home bodyweight',
    description:
      'No equipment needed. Full-body sessions you can do at home or while travelling — the same three sessions spread across whichever days you turn on.',
    minDays: 2,
    maxDays: 3,
    adaptive: true,
    experience: ['Beginner'],
    goalTags: ['General fitness', 'Consistency'],
    equipment: ['Bodyweight'],
    durationMin: 35,
    version: '1.0',
    reviewer: REVIEWER,
    sessions: [
      day('Home A', [
        ex('push-up', 3, 8, 15, 90, { loadBasis: 'bodyweight' }),
        ex('goblet-squat', 3, 10, 15, 90, { loadBasis: 'bodyweight' }),
        ex('walking-lunge', 3, 10, 12, 90, { loadBasis: 'bodyweight' }),
        ex('plank', 3, 30, 60, 60, { durationSeconds: 40, loadBasis: 'bodyweight' }),
        ex('cat-cow', 2, 8, 10, 30, { loadBasis: 'bodyweight' }),
      ]),
      day('Home B', [
        ex('bulgarian-split-squat', 3, 8, 12, 90, { loadBasis: 'bodyweight' }),
        ex('push-up', 3, 8, 15, 90, { loadBasis: 'bodyweight' }),
        ex('dead-bug', 3, 10, 15, 60, { loadBasis: 'bodyweight' }),
        ex('jumping-jack', 3, 30, 60, 60, { durationSeconds: 30, loadBasis: 'bodyweight' }),
        ex('world-greatest-stretch', 2, 5, 8, 30, { loadBasis: 'bodyweight' }),
      ]),
      day('Home C', [
        ex('goblet-squat', 3, 10, 15, 90, { loadBasis: 'bodyweight' }),
        ex('push-up', 3, 8, 15, 90, { loadBasis: 'bodyweight' }),
        ex('walking-lunge', 3, 10, 12, 90, { loadBasis: 'bodyweight' }),
        ex('hanging-leg-raise', 3, 8, 12, 90, { loadBasis: 'bodyweight' }),
        ex('stationary-cycle', 1, 10, 20, 0, { durationSeconds: 600, loadBasis: 'bodyweight' }),
      ]),
    ],
  },
];

export function getTemplate(id: string): PlanTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
