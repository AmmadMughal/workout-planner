'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getTemplate } from '@/data/templates';
import { EXERCISES, getExercise } from '@/data/exercises';
import type { Exercise } from '@/data/exercises';
import { demoDecisionFor, videoFor, VIDEO_SLUGS } from '@/data/exerciseVideos';
import { photoPathFor } from '@/data/exercisePhotos';
import { ExerciseTechniqueMedia, StartFinishCues } from '@/components/ExerciseVideo';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';
import { Btn, Card, PageTitle } from '@/components/ui';

/**
 * Exercise videos and visuals — the PPL exercises grouped Push / Pull / Legs.
 * Cards are stills only (video poster, photograph, or muscle diagram) and a
 * Video badge means a clip truly exists. Selecting a card mounts one player
 * above the grid and scrolls it into view; exercises without a clip show
 * their photograph or diagram and written positions, never a model of a
 * different movement. The only 3D here is the allowlisted stylised diagram.
 */
export default function VisualsPage() {
  const [selected, setSelected] = useState<Exercise | null>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!selected) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    playerRef.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    headingRef.current?.focus({ preventScroll: true });
  }, [selected]);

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

  const planExercises = groups.flatMap((g) => g.exercises);
  const planVideos = planExercises.filter((ex) => videoFor(ex.slug)).length;
  const selectedDecision = selected ? demoDecisionFor(selected.slug) : null;
  const selectedHasPhoto = selected ? photoPathFor(selected.slug) !== null : false;

  return (
    <div>
      <PageTitle
        title="Exercise videos and visuals"
        sub={`Every exercise in the 6-day Push / Pull / Legs plan, grouped by day type. ${planVideos} of ${planExercises.length} in this plan have video (${VIDEO_SLUGS.size} of ${EXERCISES.length} in the library); the rest show a photograph or muscle diagram with written positions.`}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/plans/template/ppl-6d"><Btn variant="secondary">Back to the PPL plan</Btn></Link>
        <Link href="/exercises"><Btn variant="secondary">Full exercise library</Btn></Link>
      </div>

      {selected && selectedDecision && (
        <div ref={playerRef} className="min-w-0 scroll-mt-4">
          <Card className="mb-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 ref={headingRef} tabIndex={-1} className="text-xl font-bold">
                  {selected.name}
                </h2>
                <p className="text-sm text-[#172B29]/70">
                  {selected.primaryMuscles.join(' · ')} — {selected.pattern}
                  {selectedDecision.kind === 'video' ? ' · Video' : selectedDecision.kind === 'stylised-3d' ? ' · 3D animation (computer model)' : ' · No video yet'}
                </p>
              </div>
              <Btn variant="secondary" onClick={() => setSelected(null)}>Close</Btn>
            </div>
            <div className="mt-3">
              <ExerciseTechniqueMedia exercise={selected} variant="inline" />
              <StartFinishCues exercise={selected} />
            </div>
            <p className="mt-3 text-sm">
              <Link href={`/exercises/${selected.slug}`} className="font-semibold text-[#133632] underline">
                Open {selected.name} — steps, do&apos;s, don&apos;ts and cues
              </Link>
            </p>
            {!(selectedDecision.kind === 'none' && !selectedHasPhoto) && (
              <div className="mt-3 [&_svg]:h-32">
                <MuscleBodyMap primaryMuscles={selected.primaryMuscles} secondaryMuscles={selected.secondaryMuscles} />
                <p className="mt-1 text-[13px] text-[#172B29]/70">Muscle diagram — approximate regions.</p>
              </div>
            )}
          </Card>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.title} className="mb-6" aria-label={`${g.title} exercises`}>
          <h2 className="mb-3 text-lg font-bold">{g.title} <span className="text-sm font-semibold text-[#172B29]/70">({g.exercises.length})</span></h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {g.exercises.map((ex) => {
              const video = videoFor(ex.slug);
              const photo = photoPathFor(ex.slug);
              const decision = demoDecisionFor(ex.slug);
              return (
                <button
                  key={ex.slug}
                  type="button"
                  onClick={() => setSelected(ex)}
                  aria-pressed={selected?.slug === ex.slug}
                  aria-label={`${ex.name}${video ? ', has video' : decision.kind === 'stylised-3d' ? ', stylised 3D movement diagram' : ', no video yet'}`}
                  className={`min-w-0 rounded-2xl border bg-white p-3 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${
                    selected?.slug === ex.slug ? 'border-[#133632] ring-2 ring-[#C9F477]' : 'border-[#CBDAD2]'
                  }`}
                >
                  <span className="relative block aspect-[4/3] w-full max-w-full overflow-hidden rounded-xl bg-[#F7FAF7]">
                    {video ? (
                      <>
                        <Image src={video.posterPath} alt="" fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover" loading="lazy" />
                        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/65 px-2 py-0.5 text-[11px] font-bold leading-none text-white">
                          ▶ Video
                        </span>
                      </>
                    ) : photo ? (
                      <Image src={photo} alt="" fill sizes="(max-width: 640px) 50vw, 240px" className="object-cover" loading="lazy" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center p-1 [&>div]:gap-1 [&_svg]:h-20 [&_svg]:w-auto [&_figcaption]:hidden">
                        <MuscleBodyMap primaryMuscles={ex.primaryMuscles} secondaryMuscles={ex.secondaryMuscles} views="both" bare />
                      </span>
                    )}
                  </span>
                  <span className="mt-2 block text-sm font-bold leading-tight">{ex.name}</span>
                  <span className="block text-xs text-[#172B29]/70">{ex.primaryMuscles.join(', ')}</span>
                  <span className="mt-1 block text-xs font-semibold text-[#133632]">
                    {decision.kind === 'video' ? 'Open video →' : decision.kind === 'stylised-3d' ? 'View 3D diagram →' : 'View positions →'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
