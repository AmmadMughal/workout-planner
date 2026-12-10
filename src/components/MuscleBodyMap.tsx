import type { Muscle } from '@/data/exercises';

/**
 * Front/back body-map silhouettes with the exercise's primary muscles highlighted.
 * Primary muscles: lime fill (#C9F477) with a dark outline. Secondary: pale green fill.
 * Pure inline SVG — no external assets.
 */

type Region = { cx: number; cy: number; rx: number; ry: number };

const FRONT: Partial<Record<Muscle, Region>> = {
  Chest: { cx: 60, cy: 52, rx: 17, ry: 11 },
  'Front delts': { cx: 38, cy: 46, rx: 7, ry: 7 },
  'Side delts': { cx: 31, cy: 50, rx: 6, ry: 7 },
  Biceps: { cx: 34, cy: 66, rx: 6, ry: 9 },
  Forearms: { cx: 30, cy: 86, rx: 5, ry: 9 },
  Abs: { cx: 60, cy: 80, rx: 11, ry: 14 },
  Quads: { cx: 50, cy: 112, rx: 8, ry: 16 },
  'Hip adductors': { cx: 60, cy: 110, rx: 5, ry: 13 },
  'Hip abductors': { cx: 40, cy: 100, rx: 6, ry: 8 },
  Calves: { cx: 50, cy: 146, rx: 5, ry: 9 },
};

const BACK: Partial<Record<Muscle, Region>> = {
  'Rear delts': { cx: 38, cy: 46, rx: 7, ry: 7 },
  'Side delts': { cx: 31, cy: 50, rx: 6, ry: 7 },
  Lats: { cx: 60, cy: 62, rx: 14, ry: 12 },
  'Upper back': { cx: 60, cy: 46, rx: 15, ry: 7 },
  'Mid back': { cx: 60, cy: 68, rx: 13, ry: 8 },
  'Lower back': { cx: 60, cy: 82, rx: 11, ry: 7 },
  Triceps: { cx: 86, cy: 66, rx: 6, ry: 9 },
  Forearms: { cx: 90, cy: 86, rx: 5, ry: 9 },
  Glutes: { cx: 60, cy: 98, rx: 13, ry: 9 },
  Hamstrings: { cx: 50, cy: 118, rx: 7, ry: 14 },
  Calves: { cx: 50, cy: 146, rx: 5, ry: 9 },
};

function Silhouette({ side, primary, secondary }: { side: 'front' | 'back'; primary: Muscle[]; secondary: Muscle[] }) {
  const regions = side === 'front' ? FRONT : BACK;
  const stroke = '#133632';
  return (
    <figure className="flex-1">
      <svg viewBox="0 0 120 168" role="img" aria-label={`${side} view, primary muscles highlighted`} className="mx-auto h-44 w-auto">
        {/* head */}
        <circle cx={60} cy={14} r={10} fill="#e6efe9" stroke={stroke} strokeWidth={2.5} />
        {/* torso */}
        <path d="M42 30 Q60 24 78 30 L76 92 Q60 98 44 92 Z" fill="#e6efe9" stroke={stroke} strokeWidth={2.5} />
        {/* arms */}
        <line x1={43} y1={34} x2={30} y2={96} stroke={stroke} strokeWidth={7} strokeLinecap="round" />
        <line x1={77} y1={34} x2={90} y2={96} stroke={stroke} strokeWidth={7} strokeLinecap="round" />
        {/* legs */}
        <line x1={52} y1={94} x2={48} y2={158} stroke={stroke} strokeWidth={8} strokeLinecap="round" />
        <line x1={68} y1={94} x2={72} y2={158} stroke={stroke} strokeWidth={8} strokeLinecap="round" />
        {/* muscle regions: mirror left-side regions to the right for symmetry */}
        {(Object.keys(regions) as Muscle[]).map((m) => {
          const r = regions[m]!;
          const isPrimary = primary.includes(m);
          const isSecondary = secondary.includes(m);
          if (!isPrimary && !isSecondary) return null;
          const mirrored: Region = { cx: 120 - r.cx, cy: r.cy, rx: r.rx, ry: r.ry };
          const fill = isPrimary ? '#C9F477' : '#a8cbb0';
          return (
            <g key={m}>
              <ellipse cx={r.cx} cy={r.cy} rx={r.rx} ry={r.ry} fill={fill} stroke={stroke} strokeWidth={isPrimary ? 2 : 1.5} />
              <ellipse cx={mirrored.cx} cy={mirrored.cy} rx={mirrored.rx} ry={mirrored.ry} fill={fill} stroke={stroke} strokeWidth={isPrimary ? 2 : 1.5} />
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
}: {
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
}) {
  return (
    <div>
      <div className="flex gap-2 rounded-xl bg-[#F7FAF7] p-2">
        <Silhouette side="front" primary={primaryMuscles} secondary={secondaryMuscles} />
        <Silhouette side="back" primary={primaryMuscles} secondary={secondaryMuscles} />
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-[#172B29]/70">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full border border-[#133632] bg-[#C9F477]" />
          Primary
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full border border-[#133632] bg-[#a8cbb0]" />
          Secondary
        </span>
      </p>
    </div>
  );
}
