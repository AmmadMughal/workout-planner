import type { Pattern } from '@/data/exercises';

/**
 * Simple SVG stick-figure illustration for an exercise's start and end positions.
 * No photos or licensed media — the figure pose varies by movement pattern and the
 * text descriptions from the catalog are shown as captions.
 */

type Pose = { head: [number, number]; torso: [number, number][]; legs: [number, number][]; arms: [number, number][] };

function poseFor(pattern: Pattern, end: boolean): Pose {
  switch (pattern) {
    case 'Squat':
      return end
        ? { head: [60, 22], torso: [[60, 30], [58, 58]], legs: [[58, 58], [40, 78], [40, 96], [58, 58], [78, 78], [78, 96]], arms: [[60, 34], [44, 52], [60, 34], [76, 52]] }
        : { head: [60, 18], torso: [[60, 26], [60, 58]], legs: [[60, 58], [52, 96], [60, 58], [70, 96]], arms: [[60, 32], [48, 48], [60, 32], [72, 48]] };
    case 'Hinge':
      return end
        ? { head: [38, 28], torso: [[44, 34], [72, 52]], legs: [[72, 52], [70, 96], [72, 52], [84, 96]], arms: [[50, 38], [56, 66], [50, 38], [62, 66]] }
        : { head: [60, 18], torso: [[60, 26], [60, 58]], legs: [[60, 58], [52, 96], [60, 58], [70, 96]], arms: [[60, 32], [48, 48], [60, 32], [72, 48]] };
    case 'Lunge':
      return end
        ? { head: [52, 20], torso: [[52, 28], [50, 56]], legs: [[50, 56], [28, 78], [28, 96], [50, 56], [74, 78], [74, 96]], arms: [[52, 32], [40, 50], [52, 32], [64, 50]] }
        : { head: [60, 18], torso: [[60, 26], [60, 58]], legs: [[60, 58], [52, 96], [60, 58], [70, 96]], arms: [[60, 32], [48, 48], [60, 32], [72, 48]] };
    case 'Horizontal push':
    case 'Vertical push':
      return end
        ? { head: [60, 52], torso: [[60, 60], [60, 82]], legs: [[60, 82], [48, 96], [60, 82], [72, 96]], arms: [[60, 62], [38, 62], [60, 62], [82, 62]] }
        : { head: [60, 60], torso: [[60, 68], [60, 88]], legs: [[60, 88], [52, 96], [60, 88], [70, 96]], arms: [[60, 70], [46, 80], [60, 70], [74, 80]] };
    case 'Horizontal pull':
    case 'Vertical pull':
      return end
        ? { head: [60, 24], torso: [[60, 32], [60, 60]], legs: [[60, 60], [52, 96], [60, 60], [70, 96]], arms: [[60, 36], [40, 20], [60, 36], [80, 20]] }
        : { head: [60, 20], torso: [[60, 28], [60, 58]], legs: [[60, 58], [52, 96], [60, 58], [70, 96]], arms: [[60, 32], [44, 52], [60, 32], [76, 52]] };
    case 'Core':
    case 'Rotation':
      return end
        ? { head: [34, 66], torso: [[40, 70], [78, 70]], legs: [[78, 70], [96, 88], [78, 70], [92, 96]], arms: [[44, 70], [60, 86], [44, 70], [66, 88]] }
        : { head: [30, 66], torso: [[36, 70], [80, 70]], legs: [[80, 70], [96, 70], [80, 70], [94, 84]], arms: [[40, 70], [40, 88], [40, 70], [56, 88]] };
    case 'Carry':
      return {
        head: [60, 16],
        torso: [[60, 24], [60, 58]],
        legs: [[60, 58], [50, 78], [58, 96], [60, 58], [72, 78], [64, 96]],
        arms: [[60, 30], [48, 56], [60, 30], [72, 56]],
      };
    default:
      return {
        head: [60, 18],
        torso: [[60, 26], [60, 58]],
        legs: [[60, 58], [52, 96], [60, 58], [70, 96]],
        arms: [[60, 32], [48, 48], [60, 32], [72, 48]],
      };
  }
}

function Figure({ pattern, end, label }: { pattern: Pattern; end: boolean; label: string }) {
  const pose = poseFor(pattern, end);
  const stroke = '#133632';
  const line = (pts: [number, number][], key: string) => (
    <polyline key={key} points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={stroke} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
  );
  return (
    <figure className="flex-1">
      <svg viewBox="0 0 120 110" role="img" aria-label={`${label} position figure`} className="h-28 w-full">
        <line x1={8} y1={100} x2={112} y2={100} stroke="#CBDAD2" strokeWidth={2} />
        <circle cx={pose.head[0]} cy={pose.head[1]} r={8} fill="none" stroke={stroke} strokeWidth={4} />
        {line(pose.torso, 'torso')}
        {pose.legs.map((_, i) => (i % 2 === 0 ? line([pose.legs[i], pose.legs[i + 1]], `leg-${i}`) : null))}
        {pose.arms.map((_, i) => (i % 2 === 0 ? line([pose.arms[i], pose.arms[i + 1]], `arm-${i}`) : null))}
      </svg>
      <figcaption className="text-center text-[13px] font-semibold text-[#172B29]">{label}</figcaption>
    </figure>
  );
}

export function ExerciseFigure({
  pattern,
  startDescription,
  endDescription,
}: {
  pattern: Pattern;
  startDescription: string;
  endDescription: string;
}) {
  return (
    <div>
      <div className="flex gap-2 rounded-xl bg-[#F7FAF7] p-2">
        <Figure pattern={pattern} end={false} label="Start" />
        <div className="flex items-center text-[#133632]" aria-hidden="true">→</div>
        <Figure pattern={pattern} end={true} label="End" />
      </div>
      <dl className="mt-2 space-y-1 text-sm">
        <div>
          <dt className="inline font-semibold">Start: </dt>
          <dd className="inline text-[#172B29]/80">{startDescription}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">End: </dt>
          <dd className="inline text-[#172B29]/80">{endDescription}</dd>
        </div>
      </dl>
    </div>
  );
}
