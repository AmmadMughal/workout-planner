'use client';

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getExercise } from '@/data/exercises';
import Image from 'next/image';
import { gifPathFor, getExerciseDetail } from '@/lib/exerciseDetail';
import { photoAltFor, photoPathFor } from '@/data/exercisePhotos';
import { homeAlternativeFor, isHomeFriendly } from '@/lib/homeGym';
import { DosDonts } from '@/components/DosDonts';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';

// Three.js is lazy-loaded inside the viewer (dynamic import in useEffect) and
// this component is client-only, so the 3D bundle never ships on other pages.
const Exercise3DViewer = dynamic(
  () => import('@/components/Exercise3DViewer').then((m) => m.Exercise3DViewer),
  {
    ssr: false,
    loading: () => <div className="skeleton h-72 rounded-2xl" aria-label="Loading 3D demo" />,
  },
);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="mb-4">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {children}
    </Card>
  );
}

export default function ExerciseDetailPage() {
  const params = useParams();
  const slug = String(params.slug);
  const ex = getExercise(slug);
  // ?frame=<0..1> freezes the 3D viewer at one rep phase — used by the GIF render script.
  // Read after mount (not during render) so server and client render identically.
  const [frame, setFrame] = useState<number | undefined>(undefined);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('frame');
    if (raw === null) return;
    const v = Number(raw);
    if (Number.isFinite(v)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFrame(Math.max(0, Math.min(1, v)));
    }
  }, []);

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
  const gif = gifPathFor(ex.slug);
  const photo = photoPathFor(ex.slug);
  const homeAlt = homeAlternativeFor(ex.slug);
  const atHome = isHomeFriendly(ex);
  const roleGroups: { label: string; items: string[] }[] = [
    { label: 'Target', items: [detail.roles.target] },
    { label: 'Synergists', items: detail.roles.synergists },
    { label: 'Dynamic stabilizers', items: detail.roles.dynamicStabilizers },
    { label: 'Stabilizers', items: detail.roles.stabilizers },
    { label: 'Antagonist stabilizers', items: detail.roles.antagonistStabilizers },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-2xl">
      <nav aria-label="Breadcrumb" className="mb-2 text-sm">
        <Link href="/exercises" className="font-semibold text-[#133632] underline">← Exercise library</Link>
        <span className="mx-1 text-[#172B29]/50">/</span>
        <span className="text-[#172B29]/70">{ex.name}</span>
      </nav>
      <PageTitle title={ex.name} sub={ex.aliases.length > 0 ? `Also called: ${ex.aliases.join(', ')}` : undefined} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Chip tone="accent">{ex.pattern}</Chip>
        <Chip>{ex.level}</Chip>
        <Chip>{ex.trackingMode === 'loaded' ? 'Reps + load' : ex.trackingMode === 'bodyweight' ? 'Reps' : ex.trackingMode === 'assisted' ? 'Reps + assistance' : ex.trackingMode === 'timed' ? 'Timed' : 'Distance'}</Chip>
        {ex.loadBasis === 'per-hand' && <Chip>Load per hand</Chip>}
      </div>

      <Card className="mb-4">
        <h2 className="mb-3 text-lg font-bold">{gif ? 'How to do it — animated GIF' : 'How to do it — 3D demo'}</h2>
        {photo && (
          <div className="relative mb-3 aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-[16/10]">
            <Image src={photo} alt={photoAltFor(ex.slug) ?? `${ex.name} photograph`} fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" priority />
            <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">Genuine photograph</span>
          </div>
        )}
        {gif && frame === undefined ? (
          <div>
            <div className="overflow-hidden rounded-2xl border border-[#CBDAD2] bg-[#0e2a27]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={gif} alt={`Animated demonstration of ${ex.name}`} width={360} height={252} className="mx-auto block h-auto w-full max-w-[360px]" />
            </div>
            <p className="mt-1.5 text-[13px] text-[#172B29]/60">Looping 3D animation of the movement — the same motion as the interactive demo below.</p>
            <div className="mt-3">
              <Exercise3DViewer
                slug={ex.slug}
                pattern={ex.pattern}
                name={ex.name}
                startDescription={ex.startDescription}
                endDescription={ex.endDescription}
                primaryMuscles={ex.primaryMuscles}
                compact
              />
            </div>
          </div>
        ) : (
          <Exercise3DViewer
            slug={ex.slug}
            pattern={ex.pattern}
            name={ex.name}
            startDescription={ex.startDescription}
            endDescription={ex.endDescription}
            primaryMuscles={ex.primaryMuscles}
            frozenPhase={frame}
            showControls={frame === undefined}
          />
        )}
        <dl className="mt-3 space-y-1 text-sm">
          <div>
            <dt className="inline font-semibold">Start: </dt>
            <dd className="inline text-[#172B29]/80">{ex.startDescription}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">End: </dt>
            <dd className="inline text-[#172B29]/80">{ex.endDescription}</dd>
          </div>
        </dl>
        {ex.setup && <p className="mt-3 text-sm text-[#172B29]/80"><strong>Setup:</strong> {ex.setup}</p>}
      </Card>

      <Section title="Overview">
        <p className="text-[#172B29]/85">{detail.overview}</p>
      </Section>

      <Section title={`How to perform ${ex.name}`}>
        <ol className="space-y-3">
          {detail.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#133632] text-sm font-bold text-white">
                {i + 1}
              </span>
              <span className="pt-0.5 text-[#172B29]/85">{s}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Tips for proper form">
        <ul className="space-y-2">
          {detail.tips.map((t) => (
            <li key={t} className="flex gap-2">
              <span aria-hidden="true" className="font-bold text-[#133632]">✓</span>
              <span className="text-[#172B29]/85">{t}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Do's and don'ts">
        <DosDonts dos={ex.dos} donts={ex.donts} />
      </Section>

      <Section title="Common mistakes">
        <ul className="space-y-3">
          {detail.mistakes.map((m) => (
            <li key={m.mistake}>
              <p className="font-semibold text-red-900">✕ {m.mistake}</p>
              <p className="mt-0.5 text-sm text-[#172B29]/70">{m.why}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={`Benefits of the ${ex.name}`}>
        <ul className="space-y-2">
          {detail.benefits.map((b) => (
            <li key={b} className="flex gap-2">
              <span aria-hidden="true" className="font-bold text-[#133632]">•</span>
              <span className="text-[#172B29]/85">{b}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="How to incorporate into your routine">
        <div className="grid gap-3 sm:grid-cols-3">
          {(
            [
              ['Beginner', detail.routine.beginner],
              ['Hypertrophy', detail.routine.hypertrophy],
              ['Strength', detail.routine.strength],
            ] as const
          ).map(([label, v]) => (
            <div key={label} className="rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
              <p className="font-bold text-[#133632]">{label}</p>
              <p className="mt-1 text-sm">
                <strong>{v.sets} sets</strong> × {v.reps}
              </p>
              <p className="text-sm text-[#172B29]/70">Rest: {v.rest}</p>
              <p className="mt-1 text-[13px] text-[#172B29]/70">{v.note}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[#172B29]/60">
          General guidance, not a prescription. If a lift feels wrong, check your form or ask a trainer before adding weight.
        </p>
      </Section>

      <Section title="Muscles worked">
        <p className="mb-3 text-sm text-[#172B29]/70">
          Front and back views — the muscles this exercise targets are in <strong className="text-[#c81e1e]">red</strong>,
          the ones that help in <strong className="text-[#15803d]">green</strong>, the rest in grey.
        </p>
        <MuscleBodyMap primaryMuscles={ex.primaryMuscles} secondaryMuscles={ex.secondaryMuscles} />
        <dl className="mt-4 space-y-2 text-sm">
          {roleGroups.map((g) => (
            <div key={g.label} className="flex flex-wrap gap-2">
              <dt className="w-44 shrink-0 font-bold">{g.label}</dt>
              <dd className="text-[#172B29]/85">{g.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm"><strong>Equipment:</strong> {ex.equipment.join(', ')}</p>
      </Section>

      <Section title="Gym or home">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
            <p className="font-bold text-[#133632]">At the gym — {ex.name}</p>
            <p className="mt-1 text-sm text-[#172B29]/70">
              {ex.equipment.join(', ')} · {ex.pattern} · {ex.level}
            </p>
          </div>
          {atHome ? (
            <div className="rounded-xl border border-[#C9F477] bg-[#f4fbe8] p-3">
              <p className="font-bold text-[#133632]">Do it at home — same move</p>
              <p className="mt-1 text-sm text-[#172B29]/70">
                This one needs no gym kit ({ex.equipment.join(', ').toLowerCase()}), so it works at home exactly as written.
              </p>
            </div>
          ) : homeAlt ? (
            <div className="rounded-xl border border-[#C9F477] bg-[#f4fbe8] p-3">
              <p className="font-bold text-[#133632]">
                Do it at home —{' '}
                <Link href={`/exercises/${homeAlt.slug}`} className="underline underline-offset-2 hover:no-underline">
                  {homeAlt.name}
                </Link>
              </p>
              <p className="mt-1 text-sm text-[#172B29]/70">
                Same muscles, home kit only ({homeAlt.equipment.join(', ')}). Swap it in on Home mode and your plan follows.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#CBDAD2] bg-[#F7FAF7] p-3">
              <p className="font-bold text-[#133632]">Do it at home</p>
              <p className="mt-1 text-sm text-[#172B29]/70">No reviewed home swap for this one yet — it stays a gym move.</p>
            </div>
          )}
        </div>
      </Section>

      <Section title="Frequently asked questions">
        <div className="space-y-4">
          {detail.faqs.map((f) => (
            <div key={f.q}>
              <p className="font-semibold">Q: {f.q}</p>
              <p className="mt-0.5 text-[#172B29]/85">A: {f.a}</p>
            </div>
          ))}
        </div>
      </Section>

      <Card>
        <h2 className="text-lg font-bold">Related exercises</h2>
        <p className="text-sm text-[#172B29]/60">Same movement pattern or muscles — switching starts a separate progress record.</p>
        <ul className="mt-2 space-y-2">
          {detail.related.map((a) => (
            <li key={a.slug}>
              <Link href={`/exercises/${a.slug}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">
                {a.name}
              </Link>
              <span className="text-sm text-[#172B29]/60"> · {a.primaryMuscles.join(', ')} · {a.equipment.join(', ')}</span>
            </li>
          ))}
          {detail.related.length === 0 && <li className="text-sm text-[#172B29]/60">No close matches — browse the full library.</li>}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/plans"><Btn variant="secondary">Open my plan</Btn></Link>
          <Link href="/exercises"><Btn>Browse all exercises</Btn></Link>
        </div>
      </Card>
    </div>
  );
}
