'use client';

import Link from 'next/link';
import Image from 'next/image';
import { getExercise } from '@/data/exercises';
import type { Exercise } from '@/data/exercises';
import { videoFor } from '@/data/exerciseVideos';
import { photoAltFor, photoPathFor } from '@/data/exercisePhotos';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';

/**
 * One shared exercise row used everywhere an exercise appears in a list:
 * Today, Plan pages, template pages, the demo, the workout logger summary
 * and the exercise library. Same look in every context:
 * a still thumbnail (video poster, photograph, or muscle diagram — never an
 * animation in a list), name, muscle chips, big load number, sets progress,
 * and a View technique button that opens the exercise page.
 */
export function ExerciseRow({
  slug,
  exercise,
  target,
  previousLoadKg,
  doneSets,
  note,
}: {
  slug: string;
  exercise?: Exercise;
  target?: {
    workingSets: number;
    repsMin: number;
    repsMax: number;
    loadKg?: number;
    loadBasis?: string;
    restSeconds?: number;
    durationSeconds?: number;
    warmupSets?: number;
  };
  previousLoadKg?: number;
  doneSets?: number;
  note?: string;
}) {
  const ex = exercise ?? getExercise(slug);
  if (!ex) return null;
  const video = videoFor(slug);
  const photo = photoPathFor(slug);
  const totalSets = target?.workingSets;
  const progress = totalSets && doneSets !== undefined ? Math.min(1, doneSets / totalSets) : null;

  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 min-w-0 rounded-xl border border-[#CBDAD2]/70 bg-white p-3 sm:flex sm:flex-nowrap sm:items-center">
      {/* Still thumbnail only: video poster, then photograph, then the muscle
          diagram in both views (back muscles are invisible from the front).
          The Video badge appears only when a clip truly exists. */}
      <span className="relative h-[4.5rem] w-20 shrink-0 min-[400px]:w-24 overflow-hidden rounded-lg bg-[#e6efe9]">
        {video ? (
          <>
            <Image src={video.posterPath} alt="" fill sizes="96px" className="object-cover" loading="lazy" />
            <span className="absolute bottom-1 left-1 rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
              ▶ Video
            </span>
          </>
        ) : photo ? (
          <Image src={photo} alt={photoAltFor(slug) ?? `${ex.name} photograph`} fill sizes="96px" className="object-cover" loading="lazy" />
        ) : (
          <span className="flex h-full w-full items-center justify-center p-1 [&>div]:gap-0.5 [&_svg]:h-12 [&_svg]:w-auto [&_figcaption]:hidden">
            <MuscleBodyMap primaryMuscles={ex.primaryMuscles} secondaryMuscles={ex.secondaryMuscles} views="both" bare />
          </span>
        )}
      </span>

      <span className="min-w-0 flex-1">
        <Link href={`/exercises/${slug}`} className="text-base font-bold leading-tight text-[#133632] underline-offset-2 hover:underline">
          {ex.name}
        </Link>
        <span className="mt-1 flex flex-wrap gap-1.5">
          {ex.primaryMuscles.map((m) => (
            <span key={m} className="rounded-full bg-[#e5484d]/10 px-2 py-0.5 text-xs font-semibold text-[#b91c1c]">
              <span className="sr-only">Primary: </span>{m}
            </span>
          ))}
          {ex.secondaryMuscles.slice(0, 2).map((m) => (
            <span key={m} className="rounded-full bg-[#22c55e]/10 px-2 py-0.5 text-xs font-semibold text-[#15803d]">
              <span className="sr-only">Secondary: </span>{m}
            </span>
          ))}
        </span>
        {target && (
          <span className="mt-1 block text-sm text-[#172B29]/70">
            <strong className="text-lg tabular-nums text-[#172B29]">
              {target.workingSets} × {target.repsMin}–{target.repsMax}
            </strong>
            {target.loadKg ? (
              <span className="tabular-nums">
                {' · '}
                <strong className="text-lg text-[#172B29]">{target.loadKg} kg</strong>
                {target.loadBasis === 'per-hand' ? ' per hand' : ''}
              </span>
            ) : (
              ''
            )}
            {target.durationSeconds ? ` · ${target.durationSeconds}s hold` : ''}
            {previousLoadKg ? ` · Previous ${previousLoadKg} kg` : ''}
            {target.restSeconds ? ` · rest ${target.restSeconds}s` : ''}
          </span>
        )}
        {!target && (
          <span className="mt-1 block text-sm text-[#172B29]/70">
            {ex.pattern} · {ex.level} · {ex.equipment.join(', ')}
          </span>
        )}
        {progress !== null && (
          <span className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="h-1.5 w-24 overflow-hidden rounded-full bg-[#e6efe9]" aria-hidden="true">
              <span className="block h-full rounded-full bg-[#22c55e]" style={{ width: `${Math.round(progress * 100)}%` }} />
            </span>
            <span className="text-xs font-semibold text-[#172B29]/70">
              {doneSets}/{totalSets} sets
            </span>
          </span>
        )}
        {note && <span className="mt-1 block text-sm italic text-[#172B29]/70">Tip: {note}</span>}
      </span>

      <Link
        href={`/exercises/${slug}`}
        className="col-span-2 flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-full border-2 border-[#133632] px-4 text-sm font-bold text-[#133632] transition-colors hover:bg-[#133632] hover:text-white sm:col-span-1 sm:w-auto"
      >
        View technique
      </Link>
    </li>
  );
}
