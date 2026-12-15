'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { getExercise, type Exercise } from '@/data/exercises';
import { getExerciseDetail } from '@/lib/exerciseDetail';
import { demoDecisionFor } from '@/data/exerciseVideos';
import { homeAlternativeFor, isHomeFriendly } from '@/lib/homeGym';
import { DosDonts } from '@/components/DosDonts';
import { ExerciseTechniqueMedia, StartFinishCues } from '@/components/ExerciseVideo';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="mb-4">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </Card>
  );
}

/** Exact kit, never "no gym kit" for something that needs a bench and dumbbells. */
function kitText(ex: Exercise): string {
  if (ex.slug === 'inverted-row') return 'a sturdy fixed bar or rack you can hang from safely';
  const kit = ex.equipment.filter((e) => e !== 'Bodyweight');
  if (kit.length === 0) return 'no equipment';
  return kit.join(', ').toLowerCase();
}

export default function ExerciseDetailPage() {
  const params = useParams();
  const slug = String(params.slug);
  const ex = getExercise(slug);

  if (!ex) {
    return (
      <div>
        <p className="text-lg font-semibold">Exercise not found.</p>
        <p className="mt-2 text-[#172B29]/70">
          It may have been renamed. <Link href="/exercises" className="font-semibold text-[#133632] underline">Back to the exercise library</Link>
        </p>
      </div>
    );
  }

  const detail = getExerciseDetail(ex);
  const decision = demoDecisionFor(ex.slug);
  const homeAlt = homeAlternativeFor(ex.slug);
  const atHome = isHomeFriendly(ex);
  // Sections render only when there is real content for them, so an exercise
  // with no authored benefits, routine or FAQs simply has a shorter page.
  const steps = detail.steps ?? [];
  // Never print the don'ts twice under a second heading.
  const detailMistakes = (detail.mistakes ?? []).filter((m) => !ex.donts.includes(m.mistake));
  const mistakes = detailMistakes.length > 0 ? detailMistakes : ex.mistakes.map((mistake) => ({ mistake, why: '' }));
  const benefits = detail.benefits ?? [];
  const faqs = detail.faqs ?? [];
  const related = detail.related ?? [];
  const routineVariants = [
    { label: 'Beginner', variant: detail.routine?.beginner },
    { label: 'Hypertrophy', variant: detail.routine?.hypertrophy },
    { label: 'Strength', variant: detail.routine?.strength },
  ].flatMap(({ label, variant }) => (variant?.sets && variant.reps ? [{ label, variant }] : []));
  const mediaHeading =
    decision.kind === 'video'
      ? 'How to do it — video'
      : decision.kind === 'stylised-3d'
        ? 'How to do it — stylised 3D movement diagram'
        : 'How to do it';

  return (
    <div className="mx-auto max-w-2xl">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm">
        <Link href="/exercises" className="font-semibold text-[#133632] underline">← Exercise library</Link>
        <span className="mx-1 text-[#172B29]/50">/</span>
        <span className="text-[#172B29]/70">{ex.name}</span>
      </nav>
      <PageTitle title={ex.name} sub={ex.aliases.length > 0 ? `Also called: ${ex.aliases.join(', ')}` : undefined} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Chip tone="accent">{ex.primaryMuscles[0]}</Chip>
        <Chip>{ex.level}</Chip>
        <Chip>{ex.trackingMode === 'loaded' ? 'Reps + load' : ex.trackingMode === 'bodyweight' ? 'Reps' : ex.trackingMode === 'assisted' ? 'Reps + assistance' : ex.trackingMode === 'timed' ? 'Timed' : 'Distance'}</Chip>
        {ex.loadBasis === 'per-hand' && <Chip>Load per hand</Chip>}
        {decision.kind === 'video' && <Chip>Video</Chip>}
      </div>

      <Card className="mb-4">
        <h2 className="mb-3 text-lg font-bold">{mediaHeading}</h2>
        {/* One primary visual: video, else the allowlisted 3D diagram, else a
            photograph or no moving demo. The muscle diagram is below. */}
        <ExerciseTechniqueMedia exercise={ex} variant="detail" diagramInFallback={false} />
        <StartFinishCues exercise={ex} />
        {ex.setup && <p className="mt-3 text-sm text-[#172B29]/80"><strong>Setup:</strong> {ex.setup}</p>}
      </Card>

      {detail.overview?.trim() && (
        <Section title="Overview">
          <p className="text-[#172B29]/85">{detail.overview}</p>
        </Section>
      )}

      {steps.length > 0 && (
        <Section title={`How to perform ${ex.name}`}>
          <ol className="space-y-3">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#133632] text-sm font-bold text-white">
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5 text-[#172B29]/85">{s}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {(ex.dos.length > 0 || ex.donts.length > 0) && (
        <Section title="Do's and don'ts">
          <DosDonts dos={ex.dos} donts={ex.donts} />
        </Section>
      )}

      {mistakes.length > 0 && (
        <Section title="Common mistakes">
          <ul className="space-y-3">
            {mistakes.map((m) => (
              <li key={m.mistake}>
                <p className="font-semibold text-red-900">✕ {m.mistake}</p>
                {m.why?.trim() && <p className="mt-0.5 text-sm text-[#172B29]/70">{m.why}</p>}
              </li>
            ))}
          </ul>
        </Section>
      )}

      {benefits.length > 0 && (
        <Section title={`Benefits of the ${ex.name}`}>
          <ul className="space-y-2">
            {benefits.map((b) => (
              <li key={b} className="flex gap-2">
                <span aria-hidden="true" className="font-bold text-[#133632]">•</span>
                <span className="min-w-0 text-[#172B29]/85">{b}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {routineVariants.length > 0 && (
        <Section title="How to incorporate into your routine">
          <div className="grid gap-3 sm:grid-cols-3">
            {routineVariants.map(({ label, variant: v }) => (
              <div key={label} className="min-w-0 rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
                <p className="font-bold text-[#133632]">{label}</p>
                <p className="mt-1 text-sm">
                  <strong>{v.sets} sets</strong> × {v.reps}
                </p>
                {v.rest && <p className="text-sm text-[#172B29]/70">Rest: {v.rest}</p>}
                {v.note && <p className="mt-1 text-[13px] text-[#172B29]/70">{v.note}</p>}
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-[#172B29]/70">
            Typical ranges, not a prescription — your plan&apos;s targets win. If a lift feels wrong, check your form or ask a trainer before adding weight.
          </p>
        </Section>
      )}

      <Section title="Muscles worked">
        <p className="mb-3 text-sm text-[#172B29]/70">
          Muscle diagram, front and back — approximate regions, not an anatomy chart or a form reference.
          The muscles this exercise targets are in <strong className="text-[#c81e1e]">red</strong>,
          the ones that also work in <strong className="text-[#15803d]">green</strong>, the rest in grey.
        </p>
        <MuscleBodyMap primaryMuscles={ex.primaryMuscles} secondaryMuscles={ex.secondaryMuscles} />
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
            <dt className="shrink-0 font-bold sm:w-44">Target</dt>
            <dd className="min-w-0 text-[#172B29]/85">{ex.primaryMuscles.join(', ')}</dd>
          </div>
          {ex.secondaryMuscles.length > 0 && (
            <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-2">
              <dt className="shrink-0 font-bold sm:w-44">Also works</dt>
              <dd className="min-w-0 text-[#172B29]/85">{ex.secondaryMuscles.join(', ')}</dd>
            </div>
          )}
        </dl>
        <p className="mt-3 text-sm"><strong>Equipment:</strong> {ex.equipment.join(', ')}</p>
      </Section>

      <Section title="Gym or home">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
            <p className="font-bold text-[#133632]">At the gym — {ex.name}</p>
            <p className="mt-1 text-sm text-[#172B29]/70">
              Needs {kitText(ex)} · {ex.level}
            </p>
          </div>
          {atHome ? (
            <div className="min-w-0 rounded-xl border border-[#C9F477] bg-[#f4fbe8] p-3">
              <p className="font-bold text-[#133632]">Do it at home — same move</p>
              <p className="mt-1 text-sm text-[#172B29]/70">
                {kitText(ex) === 'no equipment'
                  ? 'This one needs no equipment, so it works at home exactly as written.'
                  : `You can do this at home exactly as written if you have ${kitText(ex)}.`}
              </p>
            </div>
          ) : homeAlt && homeAlt.slug !== ex.slug ? (
            <div className="min-w-0 rounded-xl border border-[#C9F477] bg-[#f4fbe8] p-3">
              <p className="font-bold text-[#133632]">
                A home option —{' '}
                <Link href={`/exercises/${homeAlt.slug}`} className="underline underline-offset-2 hover:no-underline">
                  {homeAlt.name}
                </Link>
              </p>
              <p className="mt-1 text-sm text-[#172B29]/70">
                It needs {kitText(homeAlt)}. It is a different exercise, not an exact substitute, so
                swapping it in starts a separate progress record.
              </p>
            </div>
          ) : (
            <div className="min-w-0 rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
              <p className="font-bold text-[#133632]">Do it at home</p>
              <p className="mt-1 text-sm text-[#172B29]/70">
                No close home option listed for this one — it needs {kitText(ex)}.
              </p>
            </div>
          )}
        </div>
      </Section>

      {faqs.length > 0 && (
        <Section title="Frequently asked questions">
          <div className="space-y-4">
            {faqs.map((f) => (
              <div key={f.q}>
                <p className="font-semibold">Q: {f.q}</p>
                <p className="mt-0.5 text-[#172B29]/85">A: {f.a}</p>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Card>
        <h2 className="text-lg font-bold">Related exercises</h2>
        <p className="text-sm text-[#172B29]/70">Exercises that share muscles or equipment — switching starts a separate progress record.</p>
        <ul className="mt-2 space-y-2">
          {related.map((a) => (
            <li key={a.slug}>
              <Link href={`/exercises/${a.slug}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">
                {a.name}
              </Link>
              <span className="text-sm text-[#172B29]/70"> · {a.primaryMuscles.join(', ')} · {a.equipment.join(', ')}</span>
              {demoDecisionFor(a.slug).kind === 'video' && <span className="text-sm font-semibold text-[#133632]"> · Video</span>}
            </li>
          ))}
          {related.length === 0 && <li className="text-sm text-[#172B29]/70">No close matches — browse the full library.</li>}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/plans"><Btn variant="secondary">Open my plan</Btn></Link>
          <Link href="/exercises"><Btn>Browse all exercises</Btn></Link>
        </div>
      </Card>
    </div>
  );
}
