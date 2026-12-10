import Link from 'next/link';
import { EXERCISES } from '@/data/exercises';
import { ExerciseFigure } from '@/components/ExerciseFigure';
import { Btn, Card, PageTitle } from '@/components/ui';

/** Public sample exercise preview (no sign-in). */
export default function ExercisePreviewPage() {
  const sample = EXERCISES.find((e) => e.slug === 'dumbbell-bench-press') ?? EXERCISES[0];
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Exercise preview" sub="A sample from the library — start and end positions, cues and common mistakes." />
      <Card>
        <h2 className="text-xl font-bold">{sample.name}</h2>
        <p className="text-sm text-[#172B29]/70">
          {sample.primaryMuscles.join(' · ')} · {sample.pattern} · {sample.level}
        </p>
        <div className="mt-4">
          <ExerciseFigure pattern={sample.pattern} startDescription={sample.startDescription} endDescription={sample.endDescription} />
        </div>
        <h3 className="mt-4 font-bold">Cues</h3>
        <ul className="list-disc pl-5 text-[#172B29]/80">
          {sample.cues.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <h3 className="mt-4 font-bold">Common mistakes</h3>
        <ul className="list-disc pl-5 text-[#172B29]/80">
          {sample.mistakes.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/exercises">
            <Btn>Browse all {EXERCISES.length} exercises</Btn>
          </Link>
          <Link href="/demo">
            <Btn variant="secondary">View the demo</Btn>
          </Link>
        </div>
      </Card>
    </div>
  );
}
