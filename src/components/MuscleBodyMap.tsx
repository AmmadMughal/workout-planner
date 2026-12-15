import type { Muscle } from '@/data/exercises';

/**
 * Front/back body-map silhouettes in the style Ammad picked: every muscle is
 * drawn as a grey shape with a dark outline, the exercise's PRIMARY muscles
 * are filled red and its SECONDARY muscles green — like a printed anatomy
 * chart. Pure inline SVG, no external assets, so it stays sharp at any size
 * and adds zero image weight.
 *
 * Geometry: viewBox 0 0 120 168 per figure. Regions are defined for the
 * left side and mirrored for the right; `center` regions are drawn once.
 */

const GREY = '#9aa1af';
const GREY_STROKE = '#3f4756';
const RED = '#e5484d';
const RED_STROKE = '#991b1b';
const GREEN = '#22c55e';
const GREEN_STROKE = '#15803d';

import { FRONT, BACK, DIAGRAM_MUSCLES, type Region } from '@/lib/muscleDiagram';

export { DIAGRAM_MUSCLES };

function RegionShape({ r, mirror, fill, stroke, width }: { r: Region; mirror: boolean; fill: string; stroke: string; width: number }) {
  const cx = mirror ? 120 - r.cx : r.cx;
  const rotate = mirror && r.rotate !== undefined ? -r.rotate : r.rotate ?? 0;
  return (
    <ellipse
      cx={cx}
      cy={r.cy}
      rx={r.rx}
      ry={r.ry}
      fill={fill}
      stroke={stroke}
      strokeWidth={width}
      transform={rotate !== 0 ? `rotate(${rotate} ${cx} ${r.cy})` : undefined}
    />
  );
}

function Silhouette({
  side,
  primary,
  secondary,
}: {
  side: 'front' | 'back';
  primary: Muscle[];
  secondary: Muscle[];
}) {
  const regions = side === 'front' ? FRONT : BACK;
  const entries = Object.entries(regions) as [Muscle, Region][];
  const roleOf = (m: Muscle): 'primary' | 'secondary' | null =>
    primary.includes(m) ? 'primary' : secondary.includes(m) ? 'secondary' : null;
  const fillFor = (role: 'primary' | 'secondary' | null): [string, string] =>
    role === 'primary' ? [RED, RED_STROKE] : role === 'secondary' ? [GREEN, GREEN_STROKE] : [GREY, GREY_STROKE];

  return (
    <figure className="min-w-0 flex-1">
      <svg viewBox="0 0 120 168" role="img" aria-label={`${side} view, primary muscles in red, secondary in green`} className="muscle-diagram mx-auto h-44 w-auto max-w-full">
        {/* base figure: head, torso, limbs in flat grey */}
        <circle cx={60} cy={12} r={9.5} fill={GREY} stroke={GREY_STROKE} strokeWidth={1.5} />
        <path d="M55 21 L65 21 L63 29 L57 29 Z" fill={GREY} stroke={GREY_STROKE} strokeWidth={1.5} />
        <path d="M42 30 Q60 24 78 30 L77 62 L74 94 Q60 99 46 94 L43 62 Z" fill={GREY} stroke={GREY_STROKE} strokeWidth={1.5} />
        <line x1={43} y1={34} x2={30} y2={96} stroke={GREY} strokeWidth={9} strokeLinecap="round" />
        <line x1={77} y1={34} x2={90} y2={96} stroke={GREY} strokeWidth={9} strokeLinecap="round" />
        <circle cx={29} cy={99} r={4.5} fill={GREY} stroke={GREY_STROKE} strokeWidth={1.5} />
        <circle cx={91} cy={99} r={4.5} fill={GREY} stroke={GREY_STROKE} strokeWidth={1.5} />
        <line x1={52} y1={96} x2={48} y2={158} stroke={GREY} strokeWidth={10} strokeLinecap="round" />
        <line x1={68} y1={96} x2={72} y2={158} stroke={GREY} strokeWidth={10} strokeLinecap="round" />
        <ellipse cx={47} cy={162} rx={6} ry={3.5} fill={GREY} stroke={GREY_STROKE} strokeWidth={1.5} />
        <ellipse cx={73} cy={162} rx={6} ry={3.5} fill={GREY} stroke={GREY_STROKE} strokeWidth={1.5} />
        {/* pass 1: every muscle region in grey so the figure reads as an anatomy chart */}
        {entries.map(([m, r]) => {
          const [fill, stroke] = fillFor(null);
          return r.center ? (
            <RegionShape key={`${m}-c`} r={r} mirror={false} fill={fill} stroke={stroke} width={1} />
          ) : (
            <g key={m}>
              <RegionShape r={r} mirror={false} fill={fill} stroke={stroke} width={1} />
              <RegionShape r={r} mirror fill={fill} stroke={stroke} width={1} />
            </g>
          );
        })}
        {/* pass 2: highlighted muscles on top, red = primary, green = secondary */}
        {entries.map(([m, r]) => {
          const role = roleOf(m);
          if (!role) return null;
          const [fill, stroke] = fillFor(role);
          return r.center ? (
            <RegionShape key={`${m}-c-hi`} r={r} mirror={false} fill={fill} stroke={stroke} width={1.5} />
          ) : (
            <g key={`${m}-hi`}>
              <RegionShape r={r} mirror={false} fill={fill} stroke={stroke} width={1.5} />
              <RegionShape r={r} mirror fill={fill} stroke={stroke} width={1.5} />
            </g>
          );
        })}
      </svg>
      <figcaption className="text-center text-[13px] font-semibold capitalize text-[#172B29]">{side}</figcaption>
    </figure>
  );
}

export function MuscleBodyMap({
  primaryMuscles,
  secondaryMuscles,
  views = 'both',
  bare = false,
}: {
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
  views?: 'both' | 'front';
  /** No card chrome or legend — for small thumbnails. */
  bare?: boolean;
}) {
  const figures = (
    <>
      <Silhouette side="front" primary={primaryMuscles} secondary={secondaryMuscles} />
      {views === 'both' && <Silhouette side="back" primary={primaryMuscles} secondary={secondaryMuscles} />}
    </>
  );
  if (bare) {
    return <div className="flex gap-2">{figures}</div>;
  }
  return (
    <div>
      <div className="flex gap-2 rounded-xl border border-[#CBDAD2] bg-white p-2">
        {figures}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-[#172B29]/70">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-[#e5484d]" />
          Primary
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full bg-[#22c55e]" />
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
