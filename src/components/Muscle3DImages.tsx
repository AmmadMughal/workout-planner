import Image from 'next/image';
import type { Exercise } from '@/data/exercises';
import { muscle3dPath } from '@/lib/muscle3d';

/**
 * Detail-page "Muscles worked" images: original 3D renders of our own
 * procedural mannequin (see src/lib/muscle3d.ts), front and back, with the
 * exercise's primary muscles in red and secondary muscles in green.
 * Small list thumbnails keep the lightweight SVG body map for performance.
 */
export function Muscle3DImages({ exercise }: { exercise: Exercise }) {
  const primary = exercise.primaryMuscles.join(', ');
  const secondary = exercise.secondaryMuscles.join(', ');
  return (
    <div>
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-[#CBDAD2] bg-white p-2">
        {(['front', 'back'] as const).map((view) => (
          <figure key={view} className="min-w-0">
            <Image
              src={muscle3dPath(exercise.slug, view)}
              alt={`Original 3D muscle model, ${view} view, for ${exercise.name}: ${primary} highlighted in red${secondary ? `, ${secondary} in green` : ''}, other muscles in grey. Approximate regions, not an anatomy chart.`}
              width={440}
              height={600}
              sizes="(max-width: 640px) 46vw, 300px"
              className="h-auto w-full rounded-lg"
              loading="lazy"
            />
            <figcaption className="mt-1 text-center text-[13px] font-semibold capitalize text-[#172B29]">
              {view}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-[#172B29]/70">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-[#c81e1e]" />
          Primary
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-[#15803d]" />
          Secondary
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-[#9aa1af]" />
          Other muscles
        </span>
      </p>
    </div>
  );
}
