'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { EXERCISES, searchExercises } from '@/data/exercises';
import type { Equipment, Level, Muscle } from '@/data/exercises';
import { Btn, Card, Field, PageTitle, inputCls } from '@/components/ui';

const MUSCLES: Muscle[] = [
  'Chest', 'Lats', 'Upper back', 'Mid back', 'Lower back', 'Front delts', 'Side delts', 'Rear delts',
  'Biceps', 'Triceps', 'Forearms', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs', 'Core',
  'Hip abductors', 'Hip adductors',
];
const EQUIPMENT: Equipment[] = [
  'Bodyweight', 'Resistance band', 'Dumbbell', 'Kettlebell', 'Barbell', 'Cable', 'Machine', 'Pull-up bar', 'Bench', 'Cardio equipment',
];

export default function ExercisesPage() {
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | ''>('');
  const [equipment, setEquipment] = useState<Equipment | ''>('');
  const [level, setLevel] = useState<Level | ''>('');

  const results = useMemo(
    () =>
      searchExercises(query, {
        muscle: muscle || undefined,
        equipment: equipment || undefined,
        level: level || undefined,
      }),
    [query, muscle, equipment, level],
  );

  return (
    <div>
      <PageTitle title="Exercise library" sub={`${EXERCISES.length} reviewed exercises. Search names and aliases, filter by muscle, equipment and level.`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/visuals"><Btn>All Visuals — 3D gallery</Btn></Link>
      </div>
      <Card className="mb-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Search">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. rear delts, bench, row…"
              className={inputCls}
            />
          </Field>
          <Field label="Muscle">
            <select value={muscle} onChange={(e) => setMuscle(e.target.value as Muscle | '')} className={inputCls}>
              <option value="">All muscles</option>
              {MUSCLES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Equipment">
            <select value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment | '')} className={inputCls}>
              <option value="">All equipment</option>
              {EQUIPMENT.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Level">
            <select value={level} onChange={(e) => setLevel(e.target.value as Level | '')} className={inputCls}>
              <option value="">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </Field>
        </div>
        {(query || muscle || equipment || level) && (
          <Btn variant="ghost" className="mt-2" onClick={() => { setQuery(''); setMuscle(''); setEquipment(''); setLevel(''); }}>
            Clear filters
          </Btn>
        )}
      </Card>

      <p className="mb-3 text-sm text-[#172B29]/70" role="status">
        {results.length} exercise{results.length === 1 ? '' : 's'} found.
      </p>
      {results.length === 0 ? (
        <Card>
          <p className="font-semibold">No exercises match those filters.</p>
          <p className="text-sm text-[#172B29]/70">Try a broader muscle or different equipment — alternatives in the same movement pattern are listed on each exercise page.</p>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {results.map((ex) => (
            <li key={ex.slug}>
              <Link href={`/exercises/${ex.slug}`} className="block h-full">
                <Card className="h-full hover:border-[#133632]">
                  <h2 className="text-lg font-bold text-[#133632]">{ex.name}</h2>
                  <p className="text-sm text-[#172B29]/70">
                    {ex.primaryMuscles.join(' · ')} · {ex.pattern} · {ex.level}
                  </p>
                  <p className="mt-1 text-sm text-[#172B29]/60">
                    {ex.equipment.join(', ')} · {ex.trackingMode === 'loaded' ? 'Reps + load' : ex.trackingMode === 'bodyweight' ? 'Reps' : ex.trackingMode === 'assisted' ? 'Reps + assistance' : ex.trackingMode === 'timed' ? 'Timed' : 'Distance'}
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
