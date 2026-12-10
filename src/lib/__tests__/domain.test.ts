import { describe, expect, it } from 'vitest';
import {
  addDaysISO,
  bmiCategory,
  buildDayRecords,
  computeAdherence,
  computeBMI,
  computeCurrentStreak,
  computeLongestStreak,
  ftInToCm,
  kgToLb,
  lbToKg,
  nutrientsForGrams,
  scaleRecipeNutrition,
  sessionVolumeKg,
  setVolumeKg,
  sevenDayAverages,
  smallestIncrementKg,
  suggestProgression,
  sumNutrition,
  templateFits,
  templateFitMessage,
} from '../domain';
import type { DayRecord } from '../domain';
import type { UserPlan, WorkoutSession, WorkoutSet } from '../types';
import { defaultWeekdayMap } from '../types';
import { getTemplate } from '@/data/templates';
import { getExercise } from '@/data/exercises';
import { suggestableRecipes } from '@/data/recipes';

function record(date: string, type: DayRecord['type'], status: DayRecord['status']): DayRecord {
  return { date, type, status, sessionLabel: null };
}

describe('BMI', () => {
  it('70 kg and 175 cm displays BMI 22.9', () => {
    expect(computeBMI(70, 175)).toBe(22.9);
  });
  it('returns null for missing or invalid inputs', () => {
    expect(computeBMI(0, 175)).toBeNull();
    expect(computeBMI(70, 0)).toBeNull();
  });
  it('CDC labels apply only from age 20', () => {
    expect(bmiCategory(22.9, 25)).toBe('Healthy weight');
    expect(bmiCategory(22.9, 19)).toBeNull();
    expect(bmiCategory(22.9, null)).toBeNull();
  });
  it('uses unrounded BMI for category boundaries', () => {
    // 24.96 rounds to 25.0 for display but is still Healthy weight by the boundary.
    expect(bmiCategory(24.96, 30)).toBe('Healthy weight');
    expect(bmiCategory(25.0, 30)).toBe('Overweight');
    expect(bmiCategory(18.4, 30)).toBe('Underweight');
    expect(bmiCategory(31, 30)).toBe('Obesity');
  });
  it('unit conversions round-trip', () => {
    expect(Math.round(lbToKg(154) * 10) / 10).toBe(69.9);
    expect(Math.round(kgToLb(70))).toBe(154);
    expect(Math.round(ftInToCm(5, 9))).toBe(175);
  });
});

describe('streaks (spec example)', () => {
  // Monday + Wednesday complete, Thursday rest, Friday complete => streak 3.
  const records: DayRecord[] = [
    record('2026-12-07', 'training', 'completed'), // Mon
    record('2026-12-08', 'rest', 'rest'),
    record('2026-12-09', 'training', 'completed'), // Wed
    record('2026-12-10', 'rest', 'rest'), // Thu
    record('2026-12-11', 'training', 'completed'), // Fri
  ];
  it('counts three across a rest day', () => {
    expect(computeCurrentStreak(records, '2026-12-11')).toBe(3);
  });
  it('a partial next Monday breaks the streak when the day closes', () => {
    const withPartial = [...records, record('2026-12-14', 'training', 'partial')];
    expect(computeCurrentStreak(withPartial, '2026-12-14')).toBe(0);
  });
  it('an extra session never double-counts (one record per date)', () => {
    expect(computeCurrentStreak(records, '2026-12-11')).toBe(3);
  });
  it('longest streak spans neutral days and reports the range', () => {
    const longest = computeLongestStreak(records);
    expect(longest.length).toBe(3);
    expect(longest.startDate).toBe('2026-12-07');
    expect(longest.endDate).toBe('2026-12-11');
  });
  it('a missed day breaks the longest run', () => {
    const broken = [...records, record('2026-12-12', 'training', 'missed'), record('2026-12-14', 'training', 'completed')];
    expect(computeLongestStreak(broken).length).toBe(3);
  });
});

describe('adherence', () => {
  it('completed / elapsed eligible, rest days excluded', () => {
    const records: DayRecord[] = [
      record('2026-12-07', 'training', 'completed'),
      record('2026-12-08', 'rest', 'rest'),
      record('2026-12-09', 'training', 'missed'),
      record('2026-12-10', 'training', 'completed'),
      record('2026-12-11', 'training', 'upcoming'),
    ];
    const a = computeAdherence(records, '2026-12-10');
    expect(a.completed).toBe(2);
    expect(a.missed).toBe(1);
    expect(a.eligible).toBe(3);
    expect(a.rate).toBeCloseTo(2 / 3, 5);
  });
  it('empty state when no due dates', () => {
    const a = computeAdherence([record('2026-12-07', 'rest', 'rest')], '2026-12-07');
    expect(a.rate).toBeNull();
    expect(a.eligible).toBe(0);
  });
});

describe('progression', () => {
  const press = getExercise('dumbbell-bench-press')!;
  const target = { repsMin: 8, repsMax: 12, workingSets: 3, loadKg: 20 };
  const topExposure = { date: '2026-12-08', sets: [{ reps: 12, loadKg: 20 }, { reps: 12, loadKg: 20 }, { reps: 12, loadKg: 20 }] };
  it('two top-of-range exposures offer the smallest increment: 20 kg -> 22 kg per hand', () => {
    const s = suggestProgression(press, target, [topExposure, { ...topExposure, date: '2026-12-10' }], false);
    expect(s.offer).toBe(true);
    expect(s.proposedLoadKg).toBe(22);
    expect(smallestIncrementKg(press)).toBe(2);
  });
  it('one top exposure is not enough — keep the load', () => {
    const s = suggestProgression(press, target, [topExposure], false);
    expect(s.offer).toBe(false);
    expect(s.proposedLoadKg).toBeNull();
  });
  it('a 12 / 11 / 10 record displays keep — not every set at the top', () => {
    const mixed = { date: '2026-12-08', sets: [{ reps: 12, loadKg: 20 }, { reps: 11, loadKg: 20 }, { reps: 10, loadKg: 20 }] };
    const s = suggestProgression(press, target, [mixed, mixed], false);
    expect(s.offer).toBe(false);
  });
  it('discomfort suppresses the increase', () => {
    const s = suggestProgression(press, target, [topExposure, { ...topExposure, date: '2026-12-10' }], true);
    expect(s.offer).toBe(false);
    expect(s.reason).toMatch(/discomfort/i);
  });
  it('bodyweight mode suggests an extra rep instead of a load', () => {
    const pushup = getExercise('push-up')!;
    const top15 = { date: '2026-12-08', sets: [{ reps: 15, loadKg: null }, { reps: 15, loadKg: null }, { reps: 15, loadKg: null }] };
    const s = suggestProgression(pushup, { repsMin: 8, repsMax: 15, workingSets: 3 }, [top15, { ...top15, date: '2026-12-10' }], false);
    expect(s.offer).toBe(true);
    expect(s.proposedNote).toMatch(/rep/i);
  });
});

describe('nutrition', () => {
  it('150 g at 20 g protein per 100 g logs 30 g protein', () => {
    const n = nutrientsForGrams({ kcal: 150, proteinG: 20, carbG: 5, fatG: 6 }, 150);
    expect(n.proteinG).toBe(30);
    expect(n.kcal).toBe(225);
  });
  it('scaling a recipe to 1.5 servings preserves the snapshot ratio', () => {
    const n = scaleRecipeNutrition({ kcal: 400, proteinG: 30, carbG: 40, fatG: 12 }, 1.5);
    expect(n.kcal).toBe(600);
    expect(n.proteinG).toBe(45);
  });
  it('sums canonical values before rounding and shows a known subtotal with coverage', () => {
    const { totals, knownCount, totalCount } = sumNutrition([
      { kcal: 400, proteinG: 30, carbG: 40, fatG: 12 },
      { kcal: null, proteinG: 10, carbG: 20, fatG: 5 },
    ]);
    // kcal is a known subtotal (400 from the known entry); the unknown entry is flagged by coverage.
    expect(totals.kcal).toBe(400);
    expect(totals.proteinG).toBe(40);
    expect(knownCount).toBe(1);
    expect(totalCount).toBe(2);
  });
  it('peanut-excluded members never see peanut or unknown-allergen recipes', () => {
    const list = suggestableRecipes(['peanut']);
    expect(list.some((r) => r.allergens.includes('peanut'))).toBe(false);
    expect(list.some((r) => r.allergenStatus === 'unknown')).toBe(false);
    expect(list.length).toBe(20);
  });
});

describe('volume', () => {
  it('per-hand loads count both hands and warm-ups are excluded', () => {
    const press = getExercise('dumbbell-bench-press')!;
    const warmup: WorkoutSet = { id: 'w', position: 1, kind: 'warmup', side: 'both', reps: 10, loadKg: 12, status: 'synced', createdAt: '' };
    const working: WorkoutSet = { id: 's', position: 2, kind: 'working', side: 'both', reps: 12, loadKg: 20, status: 'synced', createdAt: '' };
    expect(setVolumeKg(warmup, press)).toBe(0);
    expect(setVolumeKg(working, press)).toBe(480); // 20 kg x 12 reps x 2 hands
  });
  it('session volume sums working sets only', () => {
    const session: WorkoutSession = {
      id: 's1', localDate: '2026-12-10', planDayId: null, planDayLabel: 'Push A', status: 'completed',
      startedAt: '', endedAt: '', version: 1,
      exercises: [{
        id: 'e1', exerciseSlug: 'dumbbell-bench-press', position: 1,
        target: { id: 't', exerciseSlug: 'dumbbell-bench-press', warmupSets: 1, workingSets: 3, repsMin: 8, repsMax: 12, restSeconds: 90, required: true },
        state: 'finished',
        sets: [
          { id: 'a', position: 1, kind: 'warmup', side: 'both', reps: 10, loadKg: 12, status: 'synced', createdAt: '' },
          { id: 'b', position: 2, kind: 'working', side: 'both', reps: 12, loadKg: 20, status: 'synced', createdAt: '' },
          { id: 'c', position: 3, kind: 'working', side: 'both', reps: 10, loadKg: 20, status: 'synced', createdAt: '' },
        ],
      }],
    };
    expect(sessionVolumeKg(session, getExercise)).toBe(880); // (12+10) x 20 x 2
  });
});

describe('weight averages', () => {
  it('7-day averages need at least 3 measurements', () => {
    const entries = [
      { date: '2026-12-01', kg: 70 },
      { date: '2026-12-03', kg: 71 },
    ];
    expect(sevenDayAverages(entries)).toEqual([]);
    const withThree = [...entries, { date: '2026-12-05', kg: 72 }];
    const avgs = sevenDayAverages(withThree);
    expect(avgs).toHaveLength(1);
    expect(avgs[0].avgKg).toBe(71);
    expect(avgs[0].count).toBe(3);
  });
});

describe('dynamic days and template fit', () => {
  it('PPL 6-day adapts: 3 days on fits, 2 days does not', () => {
    const ppl = getTemplate('ppl-6d')!;
    expect(templateFits(ppl, 3)).toBe(true);
    expect(templateFits(ppl, 6)).toBe(true);
    expect(templateFits(ppl, 2)).toBe(false);
    expect(templateFitMessage(ppl, 2)).toMatch(/at least 3 training days/);
  });
  it('Upper/Lower needs exactly 4 days', () => {
    const ul = getTemplate('upper-lower')!;
    expect(templateFits(ul, 4)).toBe(true);
    expect(templateFits(ul, 3)).toBe(false);
  });
  it('default week is Sat–Thu training, Friday rest', () => {
    const map = defaultWeekdayMap();
    expect(map[5]).toBe('rest');
    expect(map[6]).toBe('training');
    expect(map[7]).toBe('training');
  });
  it('buildDayRecords marks an unstarted past training day missed', () => {
    const plan = {
      id: 'p', templateId: 'ppl-6d', name: 'PPL', kind: 'template' as const,
      weekdayMap: defaultWeekdayMap(),
      sessions: getTemplate('ppl-6d')!.sessions, createdAt: '', active: true, archivedAt: null, effectiveFrom: '2026-12-01',
    } satisfies UserPlan;
    const records = buildDayRecords(plan, [], {}, [], {}, '2026-12-07', '2026-12-11', '2026-12-12');
    const mon = records.find((r) => r.date === '2026-12-07');
    expect(mon?.status).toBe('missed');
    const fri = records.find((r) => r.date === '2026-12-11');
    expect(fri?.type).toBe('rest');
    expect(addDaysISO('2026-12-07', 1)).toBe('2026-12-08');
  });
});
