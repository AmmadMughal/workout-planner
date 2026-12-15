'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { EXERCISES, searchExercises } from '@/data/exercises';
import type { Equipment, Level, Muscle } from '@/data/exercises';
import { useStore } from '@/lib/store';
import { ModeToggle } from '@/components/ModeToggle';
import { ExerciseRow } from '@/components/ExerciseRow';
import { filterExercisesForMode, isHomeFriendly } from '@/lib/homeGym';
import { Btn, Card, Field, PageTitle, inputCls } from '@/components/ui';
import { VIDEO_SLUGS } from '@/data/exerciseVideos';
import { PHOTO_SLUGS } from '@/data/exercisePhotos';

const MUSCLES: Muscle[] = [
  'Chest', 'Lats', 'Upper back', 'Mid back', 'Lower back', 'Front delts', 'Side delts', 'Rear delts',
  'Biceps', 'Triceps', 'Forearms', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Abs', 'Core',
  'Hip abductors', 'Hip adductors',
];
const EQUIPMENT: Equipment[] = [
  'Bodyweight', 'Resistance band', 'Dumbbell', 'Kettlebell', 'Barbell', 'Cable', 'Machine', 'Pull-up bar', 'Parallel bars', 'Fixed bar', 'Step or box', 'Bench', 'Cardio equipment',
];

export default function ExercisesPage() {
  const { state, update } = useStore();
  const mode = state.profile.gymMode;
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<Muscle | ''>('');
  const [equipment, setEquipment] = useState<Equipment | 'home-friendly' | ''>('');
  const [level, setLevel] = useState<Level | ''>('');

  const results = useMemo(() => {
    const found = searchExercises(query, {
      muscle: muscle || undefined,
      equipment: equipment === 'home-friendly' ? undefined : equipment || undefined,
      level: level || undefined,
    });
    const homeFiltered = equipment === 'home-friendly' ? found.filter(isHomeFriendly) : found;
    return filterExercisesForMode(homeFiltered, mode);
  }, [query, muscle, equipment, level, mode]);

  return (
    <div>
      <PageTitle
        title="Exercise library"
        sub={`${EXERCISES.length} exercises. ${VIDEO_SLUGS.size} of ${EXERCISES.length} have video; the rest use a photograph where there is an accurate one (${PHOTO_SLUGS.size} in total), written positions and a muscle diagram. Search names and aliases, filter by muscle, equipment and level.`}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/visuals"><Btn>Exercise videos and visuals</Btn></Link>
      </div>
      <div className="mb-4">
        <ModeToggle
          value={mode}
          onChange={(m) => update((prev) => ({ ...prev, profile: { ...prev.profile, gymMode: m } }))}
        />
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
              <option value="home-friendly">Home friendly — no barbell, cable or machine</option>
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
          <p className="text-sm text-[#172B29]/70">
            {mode === 'home'
              ? 'Home mode hides barbell, cable and machine exercises. Switch to Gym mode above, or try a broader muscle.'
              : 'Try a broader muscle or different equipment — related exercises are listed on each exercise page.'}
          </p>
        </Card>
      ) : (
        <ul className="space-y-2">
          {results.map((ex) => (
            <ExerciseRow key={ex.slug} slug={ex.slug} exercise={ex} />
          ))}
        </ul>
      )}
    </div>
  );
}
