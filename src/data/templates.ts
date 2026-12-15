import type { PlanDay, PlanDayExercise, PlanTemplate } from '@/lib/types';
import { uid } from '@/lib/domain';
import { getExercise } from '@/data/exercises';
import { swapForHome } from '@/lib/homeGym';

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

/* No named or qualified reviewer stands behind these templates, so nothing
   here claims a professional review; the field stays for schema compatibility. */
const REVIEWER = 'Workout Planner template';

export const TEMPLATES: PlanTemplate[] = [
  {
    id: 'ppl-6d',
    mode: 'gym',
    name: 'Push / Pull / Legs — 6 days (A/B)',
    shortName: 'PPL 6-day',
    description:
      'Push, Pull and Legs, each twice a week with A and B variations. Saturday–Thursday training, Friday off, about 60–70 minute sessions. The days are fully yours — turn any day on or off and the sessions spread across the days you choose. Starting loads are examples to change, not a prescription.',
    minDays: 3,
    maxDays: 6,
    adaptive: true,
    experience: ['Intermediate', 'Advanced'],
    goalTags: ['Muscle gain', 'Strength'],
    equipment: ['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bench', 'Pull-up bar'],
    durationMin: 65,
    version: '2.0',
    reviewer: REVIEWER,
    sessions: [
      day('Push A — Chest / Shoulders / Triceps', [
        ex('incline-dumbbell-press', 4, 8, 10, 150, { loadKg: 20, loadBasis: 'per-hand', note: 'Drive the dumbbells up in a straight line; keep your upper back pressed into the bench.' }),
        ex('dumbbell-bench-press', 3, 10, 12, 120, { loadKg: 20, loadBasis: 'per-hand', note: 'Lower with control and pause briefly at the chest — no bouncing.' }),
        ex('dumbbell-shoulder-press', 3, 8, 10, 120, { loadKg: 16, loadBasis: 'per-hand', note: 'Press straight overhead; keep your ribs down and your lower back still.' }),
        ex('lateral-raise', 3, 12, 15, 75, { loadKg: 8, loadBasis: 'per-hand', note: 'Lead with your elbows and stop at shoulder height — no swinging.' }),
        ex('cable-crossover', 3, 12, 15, 75, { loadKg: 15, loadBasis: 'total', note: 'Squeeze your chest hard as the handles meet in front of you.' }),
        ex('rope-pushdown', 3, 12, 15, 60, { loadKg: 20, loadBasis: 'total', note: 'Pin your elbows to your sides and spread the rope at the bottom.' }),
        ex('overhead-triceps-extension', 3, 10, 12, 75, { loadKg: 12, loadBasis: 'per-hand', note: 'Keep your upper arms still and let only your forearms move.' }),
      ]),
      day('Pull A — Back Width / Biceps / Rear Delts', [
        ex('pull-up', 4, 6, 10, 150, { loadBasis: 'assistance', note: 'Pull your chest to the bar; use assistance only as much as you need for full reps.' }),
        ex('barbell-row', 4, 8, 10, 150, { loadKg: 50, loadBasis: 'total', note: 'Row to your lower ribs with a flat back — no heaving with your torso.' }),
        ex('wide-grip-lat-pulldown', 3, 10, 12, 120, { loadKg: 45, loadBasis: 'total', note: 'Drive your elbows down and keep your chest tall.' }),
        ex('seated-cable-row', 3, 10, 12, 90, { loadKg: 40, loadBasis: 'total', note: 'Squeeze your shoulder blades together and hold for a beat.' }),
        ex('face-pull', 3, 15, 20, 60, { loadKg: 20, loadBasis: 'total', note: 'Pull to your forehead and rotate your hands back at the end.' }),
        ex('barbell-curl', 3, 10, 12, 75, { loadKg: 15, loadBasis: 'total', note: 'Keep your elbows glued to your sides and your torso still.' }),
        ex('hammer-curl', 3, 12, 15, 60, { loadKg: 10, loadBasis: 'per-hand', note: 'Palms face each other; control the way down.' }),
      ]),
      day('Legs A — Quads / Hamstrings / Calves / Abs', [
        ex('barbell-squat', 4, 6, 8, 180, { loadKg: 60, loadBasis: 'total', note: 'Brace hard, sit between your heels, and drive the floor away.' }),
        ex('romanian-deadlift', 4, 8, 10, 150, { loadKg: 50, loadBasis: 'total', note: 'Push your hips back with a flat back and feel the hamstrings load.' }),
        ex('bulgarian-split-squat', 3, 10, 12, 90, { loadKg: 10, loadBasis: 'per-hand', note: 'Per leg. Keep your front knee over your ankle and your torso tall.' }),
        ex('leg-extension', 3, 12, 15, 60, { loadKg: 35, loadBasis: 'total', note: 'Pause and squeeze your quads at the top of every rep.' }),
        ex('lying-leg-curl', 3, 12, 15, 60, { loadKg: 30, loadBasis: 'total', note: 'Keep your hips on the pad and lower slowly.' }),
        ex('calf-raise', 4, 12, 15, 60, { loadKg: 40, loadBasis: 'total', note: 'Full stretch at the bottom, full rise at the top — no bouncing.' }),
        ex('hanging-leg-raise', 3, 12, 15, 60, { loadBasis: 'bodyweight', note: 'Raise with your abs, not by swinging your legs.' }),
      ]),
      day('Push B — Shoulders / Chest / Triceps', [
        ex('overhead-press', 4, 6, 8, 150, { loadKg: 30, loadBasis: 'total', note: 'Squeeze your glutes, brace, and press straight up.' }),
        ex('barbell-bench-press', 4, 6, 8, 180, { loadKg: 60, loadBasis: 'total', note: 'Touch your mid-chest with control and press in a straight line.' }),
        ex('incline-dumbbell-press', 3, 10, 12, 120, { loadKg: 18, loadBasis: 'per-hand', note: 'Slow on the way down, strong on the way up.' }),
        ex('lateral-raise', 3, 15, 20, 60, { loadKg: 6, loadBasis: 'per-hand', note: 'Light weight, strict form, and a slow lower.' }),
        ex('cable-chest-fly', 3, 12, 15, 75, { loadKg: 15, loadBasis: 'total', note: 'Feel the stretch across your chest, then squeeze to close.' }),
        ex('dip', 3, 8, 12, 120, { loadBasis: 'bodyweight', note: 'Lean slightly forward for chest; stay upright for more triceps.' }),
        ex('skull-crushers', 3, 10, 12, 75, { loadKg: 15, loadBasis: 'total', note: 'Upper arms stay put — only your forearms move.' }),
      ]),
      day('Pull B — Back Thickness / Rear Delts / Biceps', [
        ex('dumbbell-row', 4, 8, 10, 120, { loadKg: 22, loadBasis: 'per-hand', note: 'Per arm. Row to your hip and keep your torso level.' }),
        ex('close-grip-lat-pulldown', 3, 10, 12, 120, { loadKg: 45, loadBasis: 'total', note: 'Pull to your upper chest with a neutral grip.' }),
        ex('rear-delt-fly', 3, 12, 15, 60, { loadKg: 7, loadBasis: 'per-hand', note: 'Lead with your elbows and squeeze your rear delts at the back.' }),
        ex('neutral-grip-cable-row', 3, 10, 12, 90, { loadKg: 40, loadBasis: 'total', note: 'Pull to your lower ribs and hold the squeeze.' }),
        ex('barbell-shrugs', 3, 12, 15, 60, { loadKg: 50, loadBasis: 'total', note: 'Lift straight up and pause at the top — no rolling your shoulders.' }),
        ex('incline-db-curl', 3, 10, 12, 75, { loadKg: 10, loadBasis: 'per-hand', note: 'Let your arms hang and stretch fully at the bottom.' }),
        ex('cable-crunch', 3, 12, 15, 60, { loadKg: 25, loadBasis: 'total', note: 'Curl your ribs toward your hips; keep your hips still.' }),
      ]),
      day('Legs B — Glutes / Hamstrings / Quads / Core', [
        ex('leg-press', 4, 10, 12, 150, { loadKg: 100, loadBasis: 'total', note: 'Lower until your knees are near 90 degrees — no bouncing the sled.' }),
        ex('hip-thrust', 4, 10, 12, 120, { loadKg: 60, loadBasis: 'total', note: 'Pause and squeeze your glutes hard at the top.' }),
        ex('walking-lunge', 3, 12, 15, 90, { loadKg: 10, loadBasis: 'per-hand', note: 'Long, controlled steps; keep your front knee tracking forward.' }),
        ex('lying-leg-curl', 3, 12, 15, 60, { loadKg: 30, loadBasis: 'total', note: 'Keep your hips on the pad and lower slowly.' }),
        ex('calf-raise', 4, 12, 15, 60, { loadKg: 40, loadBasis: 'total', note: 'Full stretch at the bottom, full rise at the top — no bouncing.' }),
        ex('plank', 3, 45, 60, 60, { durationSeconds: 45, loadBasis: 'bodyweight', note: 'One straight line from head to heels; breathe steadily.' }),
      ]),
    ],
  },
  {
    id: 'ppl-3d',
    mode: 'gym',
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
    mode: 'gym',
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
    mode: 'gym',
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
    mode: 'gym',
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
    mode: 'home',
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
  {
    id: 'home-full-body',
    name: 'Full Body Home — Dumbbell + Band',
    shortName: 'Home full body',
    description:
      'Whole-body strength at home with just dumbbells and a resistance band. Three sessions that cover push, pull, legs and core — pick two or three days a week.',
    mode: 'home',
    minDays: 2,
    maxDays: 3,
    adaptive: true,
    experience: ['Beginner', 'Intermediate'],
    goalTags: ['General fitness', 'Strength', 'Consistency'],
    equipment: ['Dumbbell', 'Resistance band', 'Bodyweight'],
    durationMin: 45,
    version: '1.0',
    reviewer: REVIEWER,
    sessions: [
      day('Home Full Body A', [
        ex('goblet-squat', 3, 8, 12, 120, { loadKg: 14, loadBasis: 'total' }),
        ex('dumbbell-bench-press', 3, 8, 12, 120, { loadKg: 16, loadBasis: 'per-hand' }),
        ex('dumbbell-row', 3, 8, 12, 90, { loadKg: 18, loadBasis: 'per-hand' }),
        ex('glute-bridge', 3, 10, 15, 90, { loadBasis: 'bodyweight' }),
        ex('plank', 3, 30, 60, 60, { durationSeconds: 40, loadBasis: 'bodyweight' }),
      ]),
      day('Home Full Body B', [
        ex('bulgarian-split-squat', 3, 8, 12, 120, { loadKg: 10, loadBasis: 'per-hand' }),
        ex('dumbbell-shoulder-press', 3, 8, 12, 120, { loadKg: 12, loadBasis: 'per-hand' }),
        ex('inverted-row', 3, 8, 12, 90, { loadBasis: 'bodyweight' }),
        ex('single-leg-romanian-deadlift', 3, 8, 12, 120, { loadKg: 10, loadBasis: 'per-hand' }),
        ex('dead-bug', 3, 10, 15, 60, { loadBasis: 'bodyweight' }),
      ]),
      day('Home Full Body C', [
        ex('walking-lunge', 3, 10, 12, 120, { loadKg: 8, loadBasis: 'per-hand' }),
        ex('push-up', 3, 8, 15, 90, { loadBasis: 'bodyweight' }),
        ex('band-pull-apart', 3, 12, 15, 60, { loadBasis: 'total' }),
        ex('biceps-curl', 3, 10, 15, 90, { loadKg: 10, loadBasis: 'per-hand' }),
        ex('overhead-triceps-extension', 3, 10, 15, 90, { loadKg: 10, loadBasis: 'per-hand' }),
      ]),
    ],
  },
];

export function getTemplate(id: string): PlanTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

/** 'gym' when unset. */
export function templateMode(t: PlanTemplate): 'gym' | 'home' | 'both' {
  return t.mode ?? 'gym';
}

export function templatesForMode(mode: 'gym' | 'home'): PlanTemplate[] {
  return TEMPLATES.filter((t) => {
    const m = templateMode(t);
    return mode === 'home' ? m === 'home' || m === 'both' : m === 'gym' || m === 'both';
  });
}

// ---------------------------------------------------------------------------
// Home PPL — derived from the gym PPL 6-day template: same six days, same
// sets/reps/rest, every exercise swapped to its home version
// (dumbbell / band / bodyweight). Built at module load so it can never drift
// from the gym template's structure.
// ---------------------------------------------------------------------------
function homePlanDay(day: PlanDay): PlanDay {
  return {
    ...day,
    id: uid(),
    label: day.label,
    exercises: day.exercises.map((pe) => {
      const swapped = swapForHome(pe.exerciseSlug);
      if (!swapped || swapped === pe.exerciseSlug) return { ...pe, id: uid() };
      const swapEx = getExercise(swapped);
      const bodyweight = !swapEx || swapEx.trackingMode === 'bodyweight' || swapEx.trackingMode === 'timed';
      const gymName = getExercise(pe.exerciseSlug)?.name ?? pe.exerciseSlug;
      return {
        ...pe,
        id: uid(),
        exerciseSlug: swapped,
        loadKg: bodyweight ? undefined : pe.loadKg,
        loadBasis: bodyweight ? 'bodyweight' : pe.loadBasis,
        note: `Home swap for ${gymName}.`,
      };
    }),
  };
}

const PPL6 = TEMPLATES.find((t) => t.id === 'ppl-6d');
if (PPL6) {
  TEMPLATES.push({
    ...PPL6,
    id: 'ppl-6d-home',
    name: 'Push / Pull / Legs — 6 days, Home',
    shortName: 'PPL 6-day Home',
    description:
      'The same 6-day Push / Pull / Legs structure as the gym version, with every barbell, cable and machine move swapped for a dumbbell, band or bodyweight version. Saturday–Thursday training, Friday off, 60–70 minute sessions.',
    mode: 'home',
    equipment: ['Dumbbell', 'Resistance band', 'Bodyweight', 'Bench'],
    durationMin: 60,
    version: '2.0',
    sessions: PPL6.sessions.map(homePlanDay),
  });
}
