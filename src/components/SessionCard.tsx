import Image from 'next/image';
import type { Muscle } from '@/data/exercises';
import { Card, Chip } from '@/components/ui';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';

/**
 * One shared session card for every training day, everywhere it appears:
 * Today, the demo, plan pages and template pages. Photo header with the
 * session name in big type, status chip, stat strip, sets progress, an
 * optional "muscles today" diagram, the exercise rows, and actions.
 */
export function SessionCard({
  title,
  image,
  status,
  stats,
  doneSets,
  totalSets,
  primaries,
  secondaries,
  children,
  actions,
  note,
}: {
  title: string;
  image: string;
  /** Accepted for call-site compatibility; the header photo is a generic
   *  training image, not this session, so it is always rendered decorative. */
  imageAlt?: string;
  status: 'completed' | 'partial' | 'due' | 'target' | null;
  stats: { label: string; value: string }[];
  doneSets?: number;
  totalSets?: number;
  primaries?: Muscle[];
  secondaries?: Muscle[];
  children: React.ReactNode;
  actions?: React.ReactNode;
  note?: string;
}) {
  const progress = totalSets && doneSets !== undefined ? Math.min(1, doneSets / totalSets) : null;
  return (
    <Card className="mb-4 overflow-hidden !p-0">
      <div className="relative min-h-36 overflow-hidden sm:min-h-44">
        <Image src={image} alt="" fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" priority={false} />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/10" aria-hidden="true" />
        {status && (
          <span className="absolute right-3 top-3">
            {status === 'completed' ? <Chip tone="good">Completed</Chip> : status === 'partial' ? <Chip tone="warn">Partial</Chip> : status === 'due' ? <Chip tone="accent">Due</Chip> : <Chip tone="accent">Target</Chip>}
          </span>
        )}
        <div className="relative flex min-h-36 flex-col justify-end p-4 pt-12 sm:min-h-44">
          <h2 className="text-xl font-extrabold leading-tight text-white drop-shadow min-[400px]:text-2xl sm:text-3xl">{title}</h2>
          {note && <p className="mt-0.5 text-sm font-semibold text-white/80">{note}</p>}
        </div>
      </div>

      <div className="p-4">
        <dl className="grid grid-cols-3 gap-2 text-center [&>*]:min-w-0">
          {stats.map((s) => (
            <div key={s.label} className="rounded-xl bg-[#F7FAF7] px-2 py-2">
              <dt className="text-[11px] font-bold uppercase tracking-wide text-[#172B29]/60">{s.label}</dt>
              <dd className="text-xl font-extrabold tabular-nums text-[#133632]">{s.value}</dd>
            </div>
          ))}
        </dl>

        {progress !== null && (
          <div className="mt-3">
            <div className="flex justify-between text-xs font-semibold text-[#172B29]/70">
              <span>{doneSets} of {totalSets} sets logged</span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#e6efe9]" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin={0} aria-valuemax={100} aria-label="Sets logged">
              <div className="h-full rounded-full bg-[#22c55e]" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </div>
        )}

        {primaries && primaries.length > 0 && (
          <details className="mt-3">
            <summary className="cursor-pointer text-sm font-semibold text-[#133632]">Muscles today — front &amp; back diagram</summary>
            <div className="mt-2 [&_svg]:h-36">
              <MuscleBodyMap primaryMuscles={primaries} secondaryMuscles={secondaries ?? []} />
            </div>
          </details>
        )}

        <div className="mt-3 space-y-2">{children}</div>

        {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
      </div>
    </Card>
  );
}

/** Photo for a session label: squat hero for Legs, dumbbells for Push, home dumbbells for Pull, stretch for the rest. */
export function sessionImage(label: string): string {
  if (/^legs/i.test(label)) return '/hero.jpg';
  if (/^push/i.test(label)) return '/gym-dumbbells.jpg';
  if (/^pull/i.test(label)) return '/home-workout.jpg';
  if (/home/i.test(label)) return '/home-workout.jpg';
  if (/full body/i.test(label)) return '/gym-stretch.jpg';
  return '/hero.jpg';
}
