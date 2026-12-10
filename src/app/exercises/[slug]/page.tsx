'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getExercise } from '@/data/exercises';
import { ExerciseFigure } from '@/components/ExerciseFigure';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';

export default function ExerciseDetailPage() {
  const params = useParams();
  const slug = String(params.slug);
  const ex = getExercise(slug);
  if (!ex) return <p>Exercise not found. <Link href="/exercises" className="underline">Back to the library</Link></p>;

  const alternatives = ex.alternatives.map((s) => getExercise(s)).filter(Boolean);

  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/exercises" className="text-sm font-semibold text-[#133632] underline">← Exercise library</Link>
      <PageTitle title={ex.name} sub={ex.aliases.length > 0 ? `Also called: ${ex.aliases.join(', ')}` : undefined} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Chip tone="accent">{ex.pattern}</Chip>
        <Chip>{ex.level}</Chip>
        <Chip>{ex.trackingMode === 'loaded' ? 'Reps + load' : ex.trackingMode === 'bodyweight' ? 'Reps' : ex.trackingMode === 'assisted' ? 'Reps + assistance' : ex.trackingMode === 'timed' ? 'Timed' : 'Distance'}</Chip>
        {ex.loadBasis === 'per-hand' && <Chip>Load per hand</Chip>}
      </div>

      <Card className="mb-4">
        <h2 className="mb-3 text-lg font-bold">Start and end positions</h2>
        <ExerciseFigure pattern={ex.pattern} startDescription={ex.startDescription} endDescription={ex.endDescription} />
        {ex.setup && <p className="mt-3 text-sm text-[#172B29]/80"><strong>Setup:</strong> {ex.setup}</p>}
      </Card>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Muscles</h2>
        <p className="mt-1 text-sm"><strong>Primary:</strong> {ex.primaryMuscles.join(', ')}</p>
        {ex.secondaryMuscles.length > 0 && <p className="mt-1 text-sm"><strong>Secondary:</strong> {ex.secondaryMuscles.join(', ')}</p>}
        <p className="mt-2 text-sm"><strong>Equipment:</strong> {ex.equipment.join(', ')}</p>
      </Card>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">How to do it</h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-[#172B29]/85">
          {ex.cues.map((c) => <li key={c}>{c}</li>)}
        </ol>
        <h3 className="mt-4 font-bold">Common mistakes</h3>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-[#172B29]/85">
          {ex.mistakes.map((m) => <li key={m}>{m}</li>)}
        </ul>
      </Card>

      <Card>
        <h2 className="text-lg font-bold">Alternatives — same movement pattern</h2>
        <p className="text-sm text-[#172B29]/60">Switching to a different exercise starts a separate record — progression does not carry over.</p>
        <ul className="mt-2 space-y-2">
          {alternatives.map((a) => (
            <li key={a!.slug}>
              <Link href={`/exercises/${a!.slug}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">
                {a!.name}
              </Link>
              <span className="text-sm text-[#172B29]/60"> · {a!.primaryMuscles.join(', ')} · {a!.equipment.join(', ')}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4">
          <Link href="/plans"><Btn variant="secondary">Open my plan</Btn></Link>
        </div>
      </Card>
    </div>
  );
}
