import type { Pattern } from '@/data/exercises';

/**
 * Pure motion model for the real-time 3D exercise viewer.
 * No Three.js import here — this module is unit-testable in Node.
 *
 * A pose is a set of joint angles (radians) plus root offsets. All values are
 * semantic: positive means "more of the named motion" (e.g. hipL > 0 swings
 * the left thigh forward, elbowL > 0 flexes the left elbow, torsoPitch > 0
 * leans the torso forward, spreadL > 0 lifts the left arm out to the side).
 * The viewer maps these onto Three.js pivot rotations.
 */

export type MotionVariant =
  | 'squat'
  | 'hinge'
  | 'bench-press'
  | 'push-up'
  | 'overhead-press'
  | 'lateral-raise'
  | 'vertical-pull'
  | 'horizontal-pull'
  | 'single-arm-row'
  | 'lunge'
  | 'carry'
  | 'plank'
  | 'crunch'
  | 'twist'
  | 'curl'
  | 'triceps-pushdown'
  | 'triceps-overhead'
  | 'walk'
  | 'jump-jack'
  | 'cycle'
  | 'mobility'
  | 'stretch'
  | 'dead-hang'
  | 'leg-raise'
  | 'dip'
  | 'fly'
  | 'leg-extension'
  | 'leg-curl'
  | 'calf-raise'
  | 'shrug'
  | 'generic';

export type Orientation = 'standing' | 'lying-back' | 'prone' | 'seated' | 'hanging';
export type Prop = 'none' | 'dumbbell' | 'barbell' | 'kettlebell' | 'bench' | 'bar';

export interface Pose3D {
  /** Hips vertical offset in metres (negative = lower). */
  rootY: number;
  /** Whole-body forward lean in radians. */
  rootPitch: number;
  torsoPitch: number;
  torsoTwist: number;
  shoulderL: number;
  shoulderR: number;
  elbowL: number;
  elbowR: number;
  hipL: number;
  hipR: number;
  kneeL: number;
  kneeR: number;
  spreadL: number;
  spreadR: number;
}

export interface MotionSpec {
  variant: MotionVariant;
  /** Seconds per full rep (loop). */
  tempoSeconds: number;
  orientation: Orientation;
  prop: Prop;
  label: string;
}

/**
 * Publishing allowlist for the stylised 3D model.
 *
 * The regex/pattern model below can produce a pose for almost any slug, but
 * most of those poses are the wrong exercise (wrong equipment, orientation
 * or support — see the 15 Dec 2026 motion audit). Only these three slugs are
 * defensibly exercise-specific, and even they are a stylised diagram, not
 * footage. Everything else, including every unknown or future slug, gets no
 * moving 3D. A camera/pose tweak does not promote a slug: adding one here
 * needs a re-audit against equipment, orientation, contact and variant.
 *
 * `motionSpecFor`/`motionVariantFor` stay internal model functions; UI code
 * must go through `publishableMotionSpecFor` or the demo decision in
 * `@/data/exerciseVideos`.
 */
export const DEFENSIBLE_3D_SLUGS = ['overhead-press', 'lateral-raise', 'biceps-curl'] as const;

export function hasDefensible3D(slug: string): boolean {
  return (DEFENSIBLE_3D_SLUGS as readonly string[]).includes(slug);
}

const NEUTRAL: Pose3D = {
  rootY: 0, rootPitch: 0, torsoPitch: 0, torsoTwist: 0,
  shoulderL: 0, shoulderR: 0, elbowL: 0.1, elbowR: 0.1,
  hipL: 0, hipR: 0, kneeL: 0.05, kneeR: 0.05,
  spreadL: 0, spreadR: 0,
};

/** Rep ease: 0 at the start pose, 1 at the end pose, back to 0. */
function repEase(phase: number): number {
  return (1 - Math.cos(2 * Math.PI * phase)) / 2;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Slug-keyword rules, checked in order. Falls back to the movement pattern. */
const SLUG_RULES: [RegExp, MotionVariant][] = [
  [/leg-extension/, 'leg-extension'],
  [/leg-curl/, 'leg-curl'],
  [/skull-crushers/, 'triceps-overhead'],
  [/barbell-shrugs|shrugs/, 'shrug'],
  [/cable-crossover|cable-fly/, 'fly'],
  [/pushdown/, 'triceps-pushdown'],
  [/cable-row/, 'horizontal-pull'],
  [/curl/, 'curl'],
  [/calf-raise/, 'calf-raise'],
  [/sumo-squat|squat|leg-press/, 'squat'],
  [/hip-thrust|glute-bridge/, 'crunch'],
  [/romanian-deadlift|deadlift|good-morning|kettlebell-swing/, 'hinge'],
  [/bench-press|incline-.*-press/, 'bench-press'],
  [/cable-chest-fly/, 'fly'],
  [/push-up/, 'push-up'],
  [/dip/, 'dip'],
  [/arnold-press|overhead-press|shoulder-press/, 'overhead-press'],
  [/lateral-raise/, 'lateral-raise'],
  [/rear-delt-fly|face-pull/, 'horizontal-pull'],
  [/lat-pulldown|pull-up|chin-up|straight-arm-pulldown/, 'vertical-pull'],
  [/dead-hang/, 'dead-hang'],
  [/hanging-leg-raise/, 'leg-raise'],
  [/dumbbell-row|t-bar-row/, 'single-arm-row'],
  [/barbell-row|seated-cable-row|inverted-row|band-pull-apart/, 'horizontal-pull'],
  [/bulgarian-split-squat|walking-lunge|step-up/, 'lunge'],
  [/farmer-carry/, 'carry'],
  [/plank|side-plank/, 'plank'],
  [/dead-bug/, 'crunch'],
  [/cable-crunch/, 'crunch'],
  [/bird-dog/, 'twist'],
  [/russian-twist|pallof-press|cable-woodchop/, 'twist'],
  [/biceps-curl|hammer-curl/, 'curl'],
  [/triceps-pushdown/, 'triceps-pushdown'],
  [/overhead-triceps-extension/, 'triceps-overhead'],
  [/treadmill-walk/, 'walk'],
  [/jumping-jack/, 'jump-jack'],
  [/stationary-cycle/, 'cycle'],
  [/cat-cow|world-greatest-stretch|arm-circle/, 'mobility'],
  [/side-lying-leg-raise|clamshell|childs-pose|standing-quad-stretch/, 'stretch'],
];

const PATTERN_FALLBACK: Record<Pattern, MotionVariant> = {
  Squat: 'squat',
  Hinge: 'hinge',
  'Horizontal push': 'bench-press',
  'Vertical push': 'overhead-press',
  'Horizontal pull': 'horizontal-pull',
  'Vertical pull': 'vertical-pull',
  Lunge: 'lunge',
  Carry: 'carry',
  Core: 'plank',
  Rotation: 'twist',
  Cardio: 'walk',
  Mobility: 'mobility',
  'Warm-up': 'mobility',
  Recovery: 'stretch',
};

export function motionVariantFor(slug: string, pattern: Pattern): MotionVariant {
  for (const [re, variant] of SLUG_RULES) {
    if (re.test(slug)) return variant;
  }
  return PATTERN_FALLBACK[pattern];
}

export const ANIMATION_VARIANTS: MotionVariant[] = [
  'squat', 'hinge', 'bench-press', 'push-up', 'overhead-press', 'lateral-raise',
  'vertical-pull', 'horizontal-pull', 'single-arm-row', 'lunge', 'carry', 'plank',
  'crunch', 'twist', 'curl', 'triceps-pushdown', 'triceps-overhead', 'walk',
  'jump-jack', 'cycle', 'mobility', 'stretch', 'dead-hang', 'leg-raise', 'dip',
  'fly', 'leg-extension', 'leg-curl', 'calf-raise', 'shrug', 'generic',
];

const SPEC_DEFAULTS: Record<MotionVariant, { tempoSeconds: number; orientation: Orientation; prop: Prop; label: string }> = {
  squat: { tempoSeconds: 2.4, orientation: 'standing', prop: 'dumbbell', label: 'Squat' },
  hinge: { tempoSeconds: 2.6, orientation: 'standing', prop: 'barbell', label: 'Hip hinge' },
  'bench-press': { tempoSeconds: 2.4, orientation: 'lying-back', prop: 'barbell', label: 'Bench press' },
  'push-up': { tempoSeconds: 2.2, orientation: 'prone', prop: 'none', label: 'Push-up' },
  'overhead-press': { tempoSeconds: 2.4, orientation: 'standing', prop: 'barbell', label: 'Overhead press' },
  'lateral-raise': { tempoSeconds: 2.2, orientation: 'standing', prop: 'dumbbell', label: 'Lateral raise' },
  'vertical-pull': { tempoSeconds: 2.4, orientation: 'standing', prop: 'bar', label: 'Vertical pull' },
  'horizontal-pull': { tempoSeconds: 2.4, orientation: 'standing', prop: 'none', label: 'Row' },
  'single-arm-row': { tempoSeconds: 2.4, orientation: 'standing', prop: 'dumbbell', label: 'One-arm row' },
  lunge: { tempoSeconds: 2.6, orientation: 'standing', prop: 'dumbbell', label: 'Lunge' },
  carry: { tempoSeconds: 2.0, orientation: 'standing', prop: 'dumbbell', label: 'Farmer carry' },
  plank: { tempoSeconds: 3.0, orientation: 'prone', prop: 'none', label: 'Plank hold' },
  crunch: { tempoSeconds: 2.2, orientation: 'lying-back', prop: 'none', label: 'Crunch' },
  twist: { tempoSeconds: 2.4, orientation: 'standing', prop: 'none', label: 'Rotation' },
  curl: { tempoSeconds: 2.2, orientation: 'standing', prop: 'dumbbell', label: 'Curl' },
  'triceps-pushdown': { tempoSeconds: 2.2, orientation: 'standing', prop: 'none', label: 'Triceps pushdown' },
  'triceps-overhead': { tempoSeconds: 2.2, orientation: 'standing', prop: 'dumbbell', label: 'Overhead extension' },
  walk: { tempoSeconds: 1.4, orientation: 'standing', prop: 'none', label: 'Walk' },
  'jump-jack': { tempoSeconds: 1.2, orientation: 'standing', prop: 'none', label: 'Jumping jack' },
  cycle: { tempoSeconds: 1.6, orientation: 'seated', prop: 'none', label: 'Cycling' },
  mobility: { tempoSeconds: 4.0, orientation: 'standing', prop: 'none', label: 'Mobility flow' },
  stretch: { tempoSeconds: 4.0, orientation: 'standing', prop: 'none', label: 'Stretch' },
  'dead-hang': { tempoSeconds: 3.0, orientation: 'hanging', prop: 'bar', label: 'Dead hang' },
  'leg-raise': { tempoSeconds: 2.6, orientation: 'hanging', prop: 'bar', label: 'Hanging leg raise' },
  dip: { tempoSeconds: 2.4, orientation: 'standing', prop: 'none', label: 'Dip' },
  fly: { tempoSeconds: 2.4, orientation: 'standing', prop: 'dumbbell', label: 'Chest fly' },
  'leg-extension': { tempoSeconds: 2.2, orientation: 'seated', prop: 'none', label: 'Leg extension' },
  'leg-curl': { tempoSeconds: 2.2, orientation: 'prone', prop: 'none', label: 'Leg curl' },
  'calf-raise': { tempoSeconds: 2.0, orientation: 'standing', prop: 'dumbbell', label: 'Calf raise' },
  shrug: { tempoSeconds: 2.0, orientation: 'standing', prop: 'barbell', label: 'Shrug' },
  generic: { tempoSeconds: 2.4, orientation: 'standing', prop: 'none', label: 'Exercise' },
};

/** Per-exercise prop overrides: the variant default is wrong for these. */
const PROP_OVERRIDES: Record<string, Prop> = {
  // A back squat carries the bar across the shoulders, not dumbbells in the hands.
  'barbell-squat': 'barbell',
  // A leg press is a machine move — no hand prop at all.
  'leg-press': 'none',
};

export function motionSpecFor(slug: string, pattern: Pattern): MotionSpec {
  const variant = motionVariantFor(slug, pattern);
  const d = SPEC_DEFAULTS[variant];
  const prop = PROP_OVERRIDES[slug] ?? d.prop;
  return { variant, ...d, prop };
}

/** The 3D spec the UI may show, or null. Null is the default for unknown slugs. */
export function publishableMotionSpecFor(slug: string, pattern: Pattern): MotionSpec | null {
  return hasDefensible3D(slug) ? motionSpecFor(slug, pattern) : null;
}

/**
 * Pose for a given animation phase (0..1, one full loop).
 * e = repEase(phase) is 0 at the start pose, 1 at the end pose, back to 0.
 * Cyclic variants (walk, carry, cycle, jack, mobility) use the phase directly.
 */
export function poseFor(variant: MotionVariant, phase: number): Pose3D {
  const p = ((phase % 1) + 1) % 1;
  const e = repEase(p);
  const s = Math.sin(2 * Math.PI * p); // -1..1, for alternating/cyclic motion
  switch (variant) {
    case 'squat':
      return { ...NEUTRAL, rootY: -0.24 * e, torsoPitch: 0.35 * e, hipL: 1.5 * e, hipR: 1.5 * e, kneeL: 1.9 * e, kneeR: 1.9 * e, shoulderL: 0.9 * e, shoulderR: 0.9 * e, elbowL: 0.3 * e, elbowR: 0.3 * e };
    case 'hinge':
      return { ...NEUTRAL, rootY: -0.06 * e, torsoPitch: 0.95 * e, hipL: 1.15 * e, hipR: 1.15 * e, kneeL: 0.35 * e, kneeR: 0.35 * e, shoulderL: 0.5 * e, shoulderR: 0.5 * e };
    case 'bench-press':
      return { ...NEUTRAL, shoulderL: 1.57 - 1.0 * e, shoulderR: 1.57 - 1.0 * e, elbowL: 0.15 + 1.35 * e, elbowR: 0.15 + 1.35 * e };
    case 'push-up':
      return { ...NEUTRAL, rootY: -0.14 * e, shoulderL: 1.15 + 0.35 * e, shoulderR: 1.15 + 0.35 * e, elbowL: 0.15 + 1.5 * e, elbowR: 0.15 + 1.5 * e, hipL: 0.05, hipR: 0.05, kneeL: 0.05, kneeR: 0.05 };
    case 'overhead-press':
      return { ...NEUTRAL, shoulderL: 0.5 + 2.3 * e, shoulderR: 0.5 + 2.3 * e, elbowL: 1.9 * (1 - e) + 0.1, elbowR: 1.9 * (1 - e) + 0.1 };
    case 'lateral-raise':
      return { ...NEUTRAL, spreadL: 0.15 + 1.25 * e, spreadR: 0.15 + 1.25 * e, elbowL: 0.25, elbowR: 0.25 };
    case 'vertical-pull':
      return { ...NEUTRAL, shoulderL: 2.9 - 2.3 * e, shoulderR: 2.9 - 2.3 * e, elbowL: 0.2 + 1.5 * e, elbowR: 0.2 + 1.5 * e };
    case 'horizontal-pull':
      return { ...NEUTRAL, torsoPitch: 0.55, rootPitch: 0.1, shoulderL: 1.15 - 0.9 * e, shoulderR: 1.15 - 0.9 * e, elbowL: 0.3 + 1.5 * e, elbowR: 0.3 + 1.5 * e, hipL: 0.5, hipR: 0.5, kneeL: 0.5, kneeR: 0.5 };
    case 'single-arm-row':
      return { ...NEUTRAL, torsoPitch: 0.6, rootPitch: 0.1, shoulderR: 1.1 - 0.85 * e, elbowR: 0.3 + 1.5 * e, shoulderL: 0.2, elbowL: 0.4, hipL: 0.5, hipR: 0.5, kneeL: 0.5, kneeR: 0.5 };
    case 'lunge':
      return { ...NEUTRAL, rootY: -0.2 * e, torsoPitch: 0.12 * e, hipL: 1.25 * e, hipR: -0.7 * e, kneeL: 1.85 * e, kneeR: 1.9 * e, shoulderL: 0.2, shoulderR: 0.2 };
    case 'carry':
      return { ...NEUTRAL, rootY: -0.03 + 0.03 * Math.abs(s), hipL: 0.55 * s, hipR: -0.55 * s, kneeL: 0.5 + 0.5 * Math.max(0, -s), kneeR: 0.5 + 0.5 * Math.max(0, s), shoulderL: -0.25 * s, shoulderR: 0.25 * s, elbowL: 0.15, elbowR: 0.15 };
    case 'plank':
      return { ...NEUTRAL, rootY: 0.02 * Math.sin(2 * Math.PI * p * 0.5), shoulderL: 1.45, shoulderR: 1.45, elbowL: 0.1, elbowR: 0.1 };
    case 'crunch':
      return { ...NEUTRAL, torsoPitch: 0.55 * e, hipL: 0.9, hipR: 0.9, kneeL: 1.1, kneeR: 1.1, shoulderL: 0.4, shoulderR: 0.4, elbowL: 0.8, elbowR: 0.8 };
    case 'twist':
      return { ...NEUTRAL, torsoTwist: 0.85 * s, shoulderL: 1.3, shoulderR: 1.3, elbowL: 0.5, elbowR: 0.5 };
    case 'curl':
      return { ...NEUTRAL, shoulderL: 0.15, shoulderR: 0.15, elbowL: 0.15 + 1.95 * e, elbowR: 0.15 + 1.95 * e };
    case 'triceps-pushdown':
      return { ...NEUTRAL, shoulderL: 0.45, shoulderR: 0.45, elbowL: 1.9 - 1.7 * e, elbowR: 1.9 - 1.7 * e };
    case 'triceps-overhead':
      return { ...NEUTRAL, shoulderL: 2.7, shoulderR: 2.7, elbowL: 1.9 - 1.4 * e, elbowR: 1.9 - 1.4 * e };
    case 'walk':
      return { ...NEUTRAL, rootY: 0.03 * Math.abs(s), hipL: 0.6 * s, hipR: -0.6 * s, kneeL: 0.4 + 0.5 * Math.max(0, -s), kneeR: 0.4 + 0.5 * Math.max(0, s), shoulderL: -0.5 * s, shoulderR: 0.5 * s, elbowL: 0.4, elbowR: 0.4 };
    case 'jump-jack': {
      const j = (1 - Math.cos(2 * Math.PI * p)) / 2;
      return { ...NEUTRAL, rootY: 0.1 * j, spreadL: 0.1 + 1.35 * j, spreadR: 0.1 + 1.35 * j, hipL: 0.35 * j, hipR: -0.35 * j, kneeL: 0.3 * j, kneeR: 0.3 * j };
    }
    case 'cycle':
      return { ...NEUTRAL, hipL: 0.9 + 0.45 * s, hipR: 0.9 - 0.45 * s, kneeL: 1.0 + 0.55 * Math.cos(2 * Math.PI * p), kneeR: 1.0 - 0.55 * Math.cos(2 * Math.PI * p), shoulderL: 0.9, shoulderR: 0.9, elbowL: 0.4, elbowR: 0.4 };
    case 'mobility':
      return { ...NEUTRAL, torsoPitch: 0.25 * e, shoulderL: 0.6 + 1.6 * e, shoulderR: 0.6 + 1.6 * e, spreadL: 0.4 * e, spreadR: 0.4 * e, hipL: 0.3 * e, hipR: 0.3 * e, kneeL: 0.3 * e, kneeR: 0.3 * e };
    case 'stretch':
      return { ...NEUTRAL, torsoPitch: 0.4 * e, torsoTwist: 0.3 * e, shoulderL: 0.5 + 1.2 * e, shoulderR: 0.5 + 0.4 * e, hipL: 0.2 * e, hipR: 0.2 * e, kneeL: 0.2 * e, kneeR: 0.2 * e };
    case 'dead-hang':
      return { ...NEUTRAL, rootPitch: 0.08 * s, shoulderL: 2.95, shoulderR: 2.95, elbowL: 0.1, elbowR: 0.1, hipL: 0.05, hipR: 0.05, kneeL: 0.15, kneeR: 0.15 };
    case 'leg-raise':
      return { ...NEUTRAL, shoulderL: 2.95, shoulderR: 2.95, elbowL: 0.1, elbowR: 0.1, hipL: 1.55 * e, hipR: 1.55 * e, kneeL: 0.25 * e, kneeR: 0.25 * e };
    case 'dip':
      return { ...NEUTRAL, rootY: -0.28 * e, shoulderL: 0.5 + 0.5 * e, shoulderR: 0.5 + 0.5 * e, elbowL: 0.25 + 1.65 * e, elbowR: 0.25 + 1.65 * e };
    case 'fly':
      return { ...NEUTRAL, shoulderL: 1.35, shoulderR: 1.35, spreadL: 1.15 - 1.0 * e, spreadR: 1.15 - 1.0 * e, elbowL: 0.25, elbowR: 0.25 };
    case 'leg-extension':
      return { ...NEUTRAL, hipL: 1.35, hipR: 1.35, kneeL: 1.5 - 1.35 * e, kneeR: 1.5 - 1.35 * e, shoulderL: 0.3, shoulderR: 0.3 };
    case 'leg-curl':
      return { ...NEUTRAL, hipL: 0.1, hipR: 0.1, kneeL: 0.2 + 1.7 * e, kneeR: 0.2 + 1.7 * e, shoulderL: 0.3, shoulderR: 0.3 };
    case 'shrug':
      return { ...NEUTRAL, rootY: 0.05 * e, shoulderL: 0.15, shoulderR: 0.15, elbowL: 0.1, elbowR: 0.1 };
    case 'calf-raise':
      return { ...NEUTRAL, rootY: 0.07 * e, hipL: 0.05, hipR: 0.05, kneeL: 0.1, kneeR: 0.1, shoulderL: 0.15, shoulderR: 0.15 };
    default:
      return { ...NEUTRAL, shoulderL: 0.5 + 0.9 * e, shoulderR: 0.5 + 0.9 * e, elbowL: 0.3 + 0.6 * e, elbowR: 0.3 + 0.6 * e, hipL: 0.25 * e, hipR: 0.25 * e, kneeL: 0.35 * e, kneeR: 0.35 * e };
  }
}

/** Phase at the end pose (repEase = 1) and at the start pose (repEase = 0). */
export const PHASE_START = 0;
export const PHASE_END = 0.5;

export function clampPhase(v: number): number {
  return clamp01(v);
}
