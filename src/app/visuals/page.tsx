'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { getTemplate } from '@/data/templates';
import { getExercise } from '@/data/exercises';
import type { Exercise } from '@/data/exercises';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';
import { ExerciseFigure } from '@/components/ExerciseFigure';
import { Btn, Card, PageTitle } from '@/components/ui';

const Exercise3DViewer = dynamic(
  () => import('@/components/Exercise3DViewer').then((m) => m.Exercise3DViewer),
  { ssr: false, loading: () => <div className="skeleton h-72 rounded-2xl" aria-label="Loading 3D viewer" /> },
);

/**
 * All Visuals — the PPL exercises grouped Push / Pull / Legs, with static
 * SVG thumbnails. Tapping a card mounts ONE 3D viewer (only one WebGL
 * context at a time) above the grid.
 */
export default function VisualsPage() {
  const [selected, setSelected] = useState<Exercise | null>(null);

  const groups = useMemo(() => {
    const template = getTemplate('ppl-6d');
    if (!template) return [] as { title: string; exercises: Exercise[] }[];
    const seen = new Set<string>();
    const pick = (labels: string[]): Exercise[] => {
      const out: Exercise[] = [];
      for (const day of template.sessions.filter((d) => labels.some((l) => d.label.startsWith(l)))) {
        for (const pe of day.exercises) {
          if (seen.has(pe.exerciseSlug)) continue;
          const ex = getExercise(pe.exerciseSlug);
          if (!ex) continue;
          seen.add(pe.exerciseSlug);
          out.push(ex);
        }
      }
      return out;
    };
    return [
      { title: 'Push', exercises: pick(['Push']) },
      { title: 'Pull', exercises: pick(['Pull']) },
      { title: 'Legs', exercises: pick(['Legs']) },
    ];
  }, []);

  return (
    <div>
      <PageTitle
        title="All Visuals"
        sub="Every exercise in the 6-day Push / Pull / Legs plan, grouped by day type. Tap any card to watch the 3D demo — drag to rotate, scroll to zoom."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/plans/template/ppl-6d"><Btn variant="secondary">Back to the PPL plan</Btn></Link>
        <Link href="/exercises"><Btn variant="secondary">Full exercise library</Btn></Link>
      </div>

      {selected && (
        <Card className="mb-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold">{selected.name}</h2>
              <p className="text-sm text-[#172B29]/60">
                {selected.primaryMuscles.join(' · ')} — {selected.pattern}
              </p>
            </div>
            <Btn variant="secondary" onClick={() => setSelected(null)}>Close viewer</Btn>
          </div>
          <div className="mt-3">
            <Exercise3DViewer
              slug={selected.slug}
              pattern={selected.pattern}
              name={selected.name}
              startDescription={selected.startDescription}
              endDescription={selected.endDescription}
            />
          </div>
          <p className="mt-3 text-sm">
            <Link href={`/exercises/${selected.slug}`} className="font-semibold text-[#133632] underline">
              Open {selected.name} — do&apos;s, don&apos;ts and cues
            </Link>
          </p>
          <div className="mt-3 [&_svg]:h-32">
            <MuscleBodyMap primaryMuscles={selected.primaryMuscles} secondaryMuscles={selected.secondaryMuscles} />
          </div>
        </Card>
      )}

      {groups.map((g) => (
        <section key={g.title} className="mb-6" aria-label={`${g.title} exercises`}>
          <h2 className="mb-3 text-lg font-bold">{g.title} <span className="text-sm font-semibold text-[#172B29]/60">({g.exercises.length})</span></h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {g.exercises.map((ex) => (
              <button
                key={ex.slug}
                type="button"
                onClick={() => setSelected(ex)}
                aria-pressed={selected?.slug === ex.slug}
                className={`rounded-2xl border bg-white p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${
                  selected?.slug === ex.slug ? 'border-[#133632] ring-2 ring-[#C9F477]' : 'border-[#CBDAD2]'
                }`}
              >
                <span className="flex h-24 items-center justify-center rounded-xl bg-[#F7FAF7]">
                  <ExerciseFigure pattern={ex.pattern} startDescription={ex.startDescription} endDescription={ex.endDescription} />
                </span>
                <span className="mt-2 block text-sm font-bold leading-tight">{ex.name}</span>
                <span className="block text-xs text-[#172B29]/60">{ex.primaryMuscles.join(', ')}</span>
                <span className="mt-1 block text-xs font-semibold text-[#133632]">Watch 3D demo →</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
