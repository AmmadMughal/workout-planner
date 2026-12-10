import { EXERCISES, getExercise, type Exercise, type Muscle, type Pattern } from '@/data/exercises';

/**
 * Per-exercise detail content, derived from the exercise's own data plus
 * standard anatomy rules keyed by movement pattern and primary muscle.
 * Copy is written in our own words (structure modelled on the common
 * exercise-guide format: overview, steps, tips, mistakes, benefits,
 * routine variants, muscle roles, FAQs, related exercises). No medical
 * claims — general fitness guidance only.
 */

export interface MuscleRoles {
  /** The main muscle the exercise is for. */
  target: Muscle;
  /** Muscles that help move the load. */
  synergists: Muscle[];
  /** Muscles that assist the movement dynamically. */
  dynamicStabilizers: Muscle[];
  /** Muscles that hold the body steady. */
  stabilizers: Muscle[];
  /** Opposing muscles that brace the movement. */
  antagonistStabilizers: Muscle[];
}

export interface RoutineVariant {
  sets: string;
  reps: string;
  rest: string;
  note: string;
}

export interface RoutinePlan {
  beginner: RoutineVariant;
  hypertrophy: RoutineVariant;
  strength: RoutineVariant;
}

export interface Faq {
  q: string;
  a: string;
}

export interface MistakeWithWhy {
  mistake: string;
  why: string;
}

export interface ExerciseDetail {
  overview: string;
  steps: string[];
  /** Form tips — the exercise's dos. */
  tips: string[];
  mistakes: MistakeWithWhy[];
  benefits: string[];
  routine: RoutinePlan;
  roles: MuscleRoles;
  faqs: Faq[];
  related: Exercise[];
}

const ANTAGONIST: Record<Muscle, Muscle[]> = {
  Chest: ['Upper back', 'Mid back', 'Rear delts'],
  Lats: ['Chest', 'Front delts'],
  'Upper back': ['Chest'],
  'Mid back': ['Chest'],
  'Lower back': ['Abs', 'Core'],
  'Front delts': ['Rear delts', 'Lats'],
  'Side delts': ['Lats'],
  'Rear delts': ['Chest', 'Front delts'],
  Biceps: ['Triceps'],
  Triceps: ['Biceps'],
  Forearms: ['Triceps'],
  Quads: ['Hamstrings', 'Glutes'],
  Hamstrings: ['Quads'],
  Glutes: ['Hip adductors', 'Quads'],
  Calves: ['Quads'],
  Abs: ['Lower back'],
  Core: ['Lower back'],
  'Hip abductors': ['Hip adductors'],
  'Hip adductors': ['Hip abductors'],
};

const SYNERGIST_FALLBACK_BY_PATTERN: Record<Pattern, Muscle[]> = {
  'Horizontal push': ['Front delts', 'Triceps'],
  'Vertical push': ['Side delts', 'Triceps'],
  'Horizontal pull': ['Biceps', 'Forearms'],
  'Vertical pull': ['Biceps', 'Forearms'],
  Squat: ['Glutes', 'Hamstrings'],
  Hinge: ['Glutes', 'Lower back'],
  Lunge: ['Glutes', 'Hamstrings'],
  Carry: ['Forearms', 'Upper back'],
  Core: ['Abs', 'Glutes'],
  Rotation: ['Abs', 'Lower back'],
  Cardio: ['Calves', 'Glutes'],
  Mobility: ['Core'],
  'Warm-up': ['Core'],
  Recovery: ['Core'],
};

const DYNAMIC_BY_PATTERN: Record<Pattern, Muscle[]> = {
  'Horizontal push': ['Triceps', 'Front delts'],
  'Vertical push': ['Triceps', 'Front delts'],
  'Horizontal pull': ['Biceps', 'Forearms'],
  'Vertical pull': ['Biceps', 'Forearms'],
  Squat: ['Glutes', 'Calves'],
  Hinge: ['Glutes', 'Hamstrings'],
  Lunge: ['Glutes', 'Calves'],
  Carry: ['Forearms', 'Upper back'],
  Core: ['Abs'],
  Rotation: ['Abs'],
  Cardio: ['Calves', 'Quads'],
  Mobility: [],
  'Warm-up': [],
  Recovery: [],
};

const STABILIZERS_BY_PATTERN: Record<Pattern, Muscle[]> = {
  'Horizontal push': ['Core', 'Upper back', 'Rear delts'],
  'Vertical push': ['Core', 'Lower back', 'Glutes', 'Upper back'],
  'Horizontal pull': ['Lower back', 'Hamstrings', 'Glutes', 'Quads', 'Core'],
  'Vertical pull': ['Core', 'Lower back'],
  Squat: ['Core', 'Lower back', 'Glutes', 'Hamstrings'],
  Hinge: ['Lower back', 'Core', 'Quads', 'Forearms'],
  Lunge: ['Core', 'Lower back', 'Hamstrings'],
  Carry: ['Core', 'Glutes', 'Lower back'],
  Core: ['Lower back', 'Glutes', 'Hip adductors'],
  Rotation: ['Lower back', 'Glutes', 'Hip abductors'],
  Cardio: ['Core', 'Glutes'],
  Mobility: ['Core'],
  'Warm-up': ['Core'],
  Recovery: ['Core'],
};

/** Hand-checked roles for the most commonly looked-up exercises. */
const ROLE_OVERRIDES: Record<string, Partial<MuscleRoles>> = {
  'dumbbell-row': {
    target: 'Lats',
    synergists: ['Upper back', 'Mid back', 'Rear delts', 'Biceps', 'Forearms'],
    dynamicStabilizers: ['Biceps', 'Triceps'],
    stabilizers: ['Lower back', 'Hamstrings', 'Glutes', 'Quads', 'Hip adductors'],
    antagonistStabilizers: ['Abs', 'Core'],
  },
  'barbell-row': {
    target: 'Lats',
    synergists: ['Upper back', 'Mid back', 'Rear delts', 'Biceps'],
    dynamicStabilizers: ['Biceps', 'Forearms'],
    stabilizers: ['Lower back', 'Hamstrings', 'Glutes', 'Quads', 'Core'],
    antagonistStabilizers: ['Abs', 'Core'],
  },
  'barbell-squat': {
    target: 'Quads',
    synergists: ['Glutes', 'Hamstrings', 'Calves'],
    dynamicStabilizers: ['Glutes', 'Calves'],
    stabilizers: ['Core', 'Lower back', 'Hamstrings'],
    antagonistStabilizers: ['Hamstrings'],
  },
  deadlift: {
    target: 'Hamstrings',
    synergists: ['Glutes', 'Lower back', 'Quads', 'Forearms'],
    dynamicStabilizers: ['Glutes', 'Quads'],
    stabilizers: ['Lower back', 'Core', 'Upper back'],
    antagonistStabilizers: ['Abs', 'Core'],
  },
  'romanian-deadlift': {
    target: 'Hamstrings',
    synergists: ['Glutes', 'Lower back'],
    dynamicStabilizers: ['Glutes'],
    stabilizers: ['Lower back', 'Core', 'Quads'],
    antagonistStabilizers: ['Abs', 'Core'],
  },
  'barbell-bench-press': {
    target: 'Chest',
    synergists: ['Front delts', 'Triceps'],
    dynamicStabilizers: ['Triceps'],
    stabilizers: ['Core', 'Upper back', 'Rear delts'],
    antagonistStabilizers: ['Upper back', 'Rear delts'],
  },
  'dumbbell-bench-press': {
    target: 'Chest',
    synergists: ['Front delts', 'Triceps'],
    dynamicStabilizers: ['Triceps'],
    stabilizers: ['Core', 'Upper back', 'Rear delts'],
    antagonistStabilizers: ['Upper back', 'Rear delts'],
  },
  'pull-up': {
    target: 'Lats',
    synergists: ['Biceps', 'Forearms', 'Rear delts', 'Lower back'],
    dynamicStabilizers: ['Biceps', 'Forearms'],
    stabilizers: ['Core', 'Lower back'],
    antagonistStabilizers: ['Chest', 'Front delts'],
  },
  'overhead-press': {
    target: 'Front delts',
    synergists: ['Side delts', 'Triceps', 'Upper back'],
    dynamicStabilizers: ['Triceps'],
    stabilizers: ['Core', 'Lower back', 'Glutes'],
    antagonistStabilizers: ['Lats', 'Rear delts'],
  },
  'hip-thrust': {
    target: 'Glutes',
    synergists: ['Hamstrings', 'Quads'],
    dynamicStabilizers: ['Hamstrings'],
    stabilizers: ['Core', 'Lower back'],
    antagonistStabilizers: ['Hip adductors', 'Quads'],
  },
  'leg-press': {
    target: 'Quads',
    synergists: ['Glutes', 'Hamstrings', 'Calves'],
    dynamicStabilizers: ['Glutes', 'Calves'],
    stabilizers: ['Core', 'Lower back'],
    antagonistStabilizers: ['Hamstrings'],
  },
  plank: {
    target: 'Core',
    synergists: ['Abs', 'Glutes', 'Quads'],
    dynamicStabilizers: ['Abs'],
    stabilizers: ['Lower back', 'Glutes', 'Hip adductors'],
    antagonistStabilizers: ['Lower back'],
  },
  'barbell-curl': {
    target: 'Biceps',
    synergists: ['Forearms'],
    dynamicStabilizers: ['Forearms'],
    stabilizers: ['Core', 'Lower back'],
    antagonistStabilizers: ['Triceps'],
  },
  'push-up': {
    target: 'Chest',
    synergists: ['Front delts', 'Triceps', 'Core'],
    dynamicStabilizers: ['Triceps'],
    stabilizers: ['Core', 'Glutes', 'Quads'],
    antagonistStabilizers: ['Upper back', 'Rear delts'],
  },
};

function unique<T>(items: T[]): T[] {
  return [...new Set(items)];
}

export function getMuscleRoles(ex: Exercise): MuscleRoles {
  const override = ROLE_OVERRIDES[ex.slug];
  if (override && override.target && override.synergists && override.stabilizers) {
    // Deduplicate across groups so no muscle appears twice.
    const taken = new Set<Muscle>([override.target]);
    const pick = (items: Muscle[] | undefined): Muscle[] =>
      (items ?? []).filter((m) => {
        if (taken.has(m)) return false;
        taken.add(m);
        return true;
      });
    return {
      target: override.target,
      synergists: pick(override.synergists),
      dynamicStabilizers: pick(override.dynamicStabilizers),
      stabilizers: pick(override.stabilizers),
      antagonistStabilizers: (override.antagonistStabilizers ?? []).filter((m) => !taken.has(m)),
    };
  }
  const target = ex.primaryMuscles[0];
  const taken = new Set<Muscle>([target]);
  const synergists = unique([...ex.primaryMuscles.slice(1), ...ex.secondaryMuscles]).filter((m) => {
    if (taken.has(m)) return false;
    taken.add(m);
    return true;
  });
  // Isolation moves sometimes list no secondary muscles — fall back to the
  // pattern's usual helpers so the synergists list is never empty.
  if (synergists.length === 0) {
    for (const m of SYNERGIST_FALLBACK_BY_PATTERN[ex.pattern]) {
      if (!taken.has(m)) {
        synergists.push(m);
        taken.add(m);
      }
    }
  }
  const dynamicStabilizers = DYNAMIC_BY_PATTERN[ex.pattern].filter((m) => {
    if (taken.has(m)) return false;
    taken.add(m);
    return true;
  });
  const stabilizers = STABILIZERS_BY_PATTERN[ex.pattern].filter((m) => {
    if (taken.has(m)) return false;
    taken.add(m);
    return true;
  });
  // Last resort so the stabilizers list is never empty.
  if (stabilizers.length === 0) {
    for (const m of ['Core', 'Lower back', 'Glutes', 'Abs'] as Muscle[]) {
      if (!taken.has(m)) {
        stabilizers.push(m);
        taken.add(m);
        break;
      }
    }
  }
  const antagonistStabilizers = (ANTAGONIST[target] ?? ['Core']).filter((m) => !taken.has(m));
  return { target, synergists, dynamicStabilizers, stabilizers, antagonistStabilizers };
}

const OVERVIEW_BY_PATTERN: Record<Pattern, string> = {
  'Horizontal push':
    'As a pressing movement, it builds upper-body pushing strength and carries over to everyday pushing tasks.',
  'Vertical push':
    'As an overhead pressing movement, it builds shoulder strength and supports a stable, upright posture.',
  'Horizontal pull':
    'As a rowing movement, it builds back strength, improves posture, and balances the pressing work in your plan.',
  'Vertical pull':
    'As a vertical pulling movement, it builds back width and pulling strength, and supports shoulder health.',
  Squat:
    'As a squat-pattern movement, it builds leg strength through the hips and knees and carries over to standing, climbing and lifting.',
  Hinge:
    'As a hip-hinge movement, it builds the posterior chain — glutes, hamstrings and lower back — and improves how you lift from the floor.',
  Lunge:
    'As a single-leg movement, it builds leg strength and balance, and works the hips and knees through a long range of motion.',
  Carry:
    'As a loaded carry, it builds grip strength, posture and total-body stability under load.',
  Core: 'As a core movement, it builds a stronger, more stable midsection that supports every other lift.',
  Rotation:
    'As a rotational movement, it builds core strength and control through twisting, which carries over to sport and everyday movement.',
  Cardio:
    'As a cardio movement, it improves heart and lung fitness and supports recovery between harder sessions.',
  Mobility:
    'As a mobility movement, it improves range of motion and movement quality, and helps you feel looser before training.',
  'Warm-up':
    'As a warm-up movement, it raises blood flow and prepares the joints and muscles for training.',
  Recovery:
    'As a recovery movement, it eases stiffness and helps you wind down after training.',
};

export function getOverview(ex: Exercise): string {
  // Main target comes from the muscle-role table (same source as the
  // Muscles Worked section) so the two never contradict each other.
  const roles = getMuscleRoles(ex);
  const target = roles.target;
  const synergists = roles.synergists.length > 0 ? ` It also works the ${roles.synergists.join(', ')}.` : '';
  return `The ${ex.name.toLowerCase()} is a ${ex.level.toLowerCase()} ${ex.pattern.toLowerCase()} exercise that mainly targets the ${target}.${synergists} ${OVERVIEW_BY_PATTERN[ex.pattern]}`;
}

export function getHowToSteps(ex: Exercise): string[] {
  const steps: string[] = [];
  if (ex.setup) steps.push(`Setup: ${ex.setup}`);
  steps.push(`Starting position: ${ex.startDescription}`);
  for (const cue of ex.cues) steps.push(cue);
  steps.push(
    ex.trackingMode === 'timed'
      ? 'Hold or repeat with control, then return to the start position and rest before the next set.'
      : 'Lower or return to the start with control, then repeat for the target reps.',
  );
  // Dedupe near-identical steps (setup often restates the start position in
  // different words): drop a step when it is a substring of an earlier one,
  // or when >65% of its words already appeared in an earlier step.
  const words = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean));
  const seen: { text: string; words: Set<string> }[] = [];
  return steps.filter((t) => {
    const w = words(t);
    for (const prev of seen) {
      const normPrev = prev.text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const normT = t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      if (normT.includes(normPrev) || normPrev.includes(normT)) return false;
      const overlap = [...w].filter((x) => prev.words.has(x)).length;
      const smaller = Math.min(w.size, prev.words.size);
      if (smaller >= 8 && overlap / smaller > 0.65) return false;
    }
    seen.push({ text: t, words: w });
    return true;
  });
}

const WHY_RULES: [RegExp, string][] = [
  [/round/i, 'Rounding the back loads the spine instead of the target muscles and raises injury risk.'],
  [/swing|momentum|jerk/i, 'Using momentum takes the work off the target muscles and makes the lift harder to control.'],
  [/flare/i, 'Flaring shifts load onto the shoulder joint and away from the target muscles.'],
  [/bounce/i, 'Bouncing removes tension at the hardest point and can strain joints.'],
  [/arch/i, 'Arching the lower back loads the spine and reduces the work done by the target muscles.'],
  [/lean/i, 'Leaning or swinging turns a strict lift into a full-body movement and hides weak spots.'],
  [/lock/i, 'Locking out puts the load on the joint instead of the muscle.'],
  [/shrug/i, 'Shrugging shifts the work to the traps and away from the target muscles.'],
  [/grip/i, 'A poor grip makes the weight harder to control and limits how much you can lift safely.'],
  [/breath/i, 'Holding your breath raises blood pressure — breathe out on the effort instead.'],
  [/rush|fast|quick/i, 'Rushing the reps removes control and makes good form much harder to keep.'],
];

export function whyItMatters(mistake: string): string {
  for (const [re, why] of WHY_RULES) {
    if (re.test(mistake)) return why;
  }
  return 'Small form slips like this reduce how much the target muscles work and raise injury risk over time.';
}

const BENEFITS_BY_PATTERN: Record<Pattern, string[]> = {
  'Horizontal push': [
    'Builds pressing strength and upper-body muscle',
    'Improves pushing power for sport and everyday tasks',
    'Supports balanced shoulder development when paired with pulling work',
    'Easy to progress by adding small amounts of load',
  ],
  'Vertical push': [
    'Builds strong, stable shoulders',
    'Improves overhead strength and posture',
    'Supports pressing power in sport and everyday lifting',
    'Easy to progress by adding small amounts of load',
  ],
  'Horizontal pull': [
    'Builds a stronger, wider back',
    'Improves posture by strengthening the muscles that pull the shoulders back',
    'Improves grip and pulling power',
    'Balances the pressing work in your plan',
  ],
  'Vertical pull': [
    'Builds back width and pulling strength',
    'Improves shoulder health and control overhead',
    'Supports posture and a strong grip',
    'Easy to progress with assistance, bands or added load',
  ],
  Squat: [
    'Builds strong legs and glutes',
    'Improves everyday strength for standing, climbing and lifting',
    'Supports knee and hip stability when done with good depth and control',
    'A big compound lift that carries over to sport',
  ],
  Hinge: [
    'Builds the posterior chain — glutes, hamstrings and lower back',
    'Improves hip strength and hinge mechanics for lifting from the floor',
    'Supports posture and lower-back resilience',
    'Carries over to running, jumping and deadlifts',
  ],
  Lunge: [
    'Builds single-leg strength and balance',
    'Improves hip and knee stability',
    'Works the glutes and quads through a long range of motion',
    'Useful for sport and everyday movement',
  ],
  Carry: [
    'Builds grip strength and total-body stability',
    'Improves posture under load',
    'Carries over to everyday carrying and lifting',
    'Simple to progress by adding load or distance',
  ],
  Core: [
    'Builds a stronger, more stable midsection',
    'Supports posture and protects the lower back during heavy lifts',
    'Improves balance and control in other exercises',
    'Easy to progress with time or added load',
  ],
  Rotation: [
    'Builds rotational strength and control',
    'Supports the core through twisting movements',
    'Useful for sport and everyday reaching and turning',
    'Easy to progress with load or range',
  ],
  Cardio: [
    'Improves heart and lung fitness',
    'Supports recovery between harder sessions',
    'Easy on the joints at a conversational pace',
    'Helps you hit your daily step target',
  ],
  Mobility: [
    'Improves range of motion and movement quality',
    'Prepares the body for training and reduces stiffness',
    'Low effort — safe to do often',
    'Supports long-term joint health',
  ],
  'Warm-up': [
    'Raises blood flow and prepares muscles for training',
    'Improves range of motion before the first working set',
    'Low effort — safe to do before every session',
    'Supports long-term joint health',
  ],
  Recovery: [
    'Eases stiffness after training',
    'Helps you wind down and recover between sessions',
    'Low effort — safe to do daily',
    'Supports long-term joint health',
  ],
};

export function getRoutine(ex: Exercise): RoutinePlan {
  if (ex.pattern === 'Cardio') {
    return {
      beginner: { sets: '2–3', reps: '10–15 min', rest: '—', note: 'Easy, conversational pace.' },
      hypertrophy: { sets: '3–4', reps: '15–20 min', rest: '—', note: 'Steady pace, still able to talk.' },
      strength: { sets: '3–5', reps: '20–30 min', rest: '—', note: 'Build up duration gradually.' },
    };
  }
  if (ex.trackingMode === 'timed') {
    return {
      beginner: { sets: '2–3', reps: '20–30 sec', rest: '60 sec', note: 'Stop the set when form breaks down.' },
      hypertrophy: { sets: '3–4', reps: '30–45 sec', rest: '60 sec', note: 'Quality holds beat longer, sloppy holds.' },
      strength: { sets: '4–5', reps: '45–60 sec', rest: '90 sec', note: 'Add load or a harder variation when 60 sec is easy.' },
    };
  }
  if (ex.trackingMode === 'distance') {
    return {
      beginner: { sets: '2–3', reps: '200–400 m', rest: '2 min', note: 'Easy pace, focus on form.' },
      hypertrophy: { sets: '3–4', reps: '400–800 m', rest: '2 min', note: 'Steady effort with good form.' },
      strength: { sets: '4–5', reps: '800 m+', rest: '3 min', note: 'Build distance gradually.' },
    };
  }
  if (ex.trackingMode === 'bodyweight' || ex.trackingMode === 'assisted') {
    return {
      beginner: { sets: '2–3', reps: '8–10', rest: '60–90 sec', note: 'Use an easier variation if you cannot keep good form.' },
      hypertrophy: { sets: '3–4', reps: '10–15', rest: '60–90 sec', note: 'Add reps or a harder variation when the top range is easy.' },
      strength: { sets: '4–5', reps: '5–8', rest: '2–3 min', note: 'Use the hardest variation you can do cleanly.' },
    };
  }
  return {
    beginner: { sets: '2–3', reps: '10–12', rest: '60–90 sec', note: 'Use a light weight and focus on form.' },
    hypertrophy: { sets: '3–4', reps: '8–12', rest: '60–90 sec', note: 'Moderate to heavy, control the lowering phase.' },
    strength: { sets: '4–5', reps: '6–8', rest: '2–3 min', note: 'Heavier load, full rest between sets.' },
  };
}

function frequencyAnswer(ex: Exercise): string {
  if (ex.pattern === 'Core' || ex.pattern === 'Mobility' || ex.pattern === 'Recovery' || ex.pattern === 'Warm-up') {
    return 'Most days is fine — these are low-fatigue movements, so you can include them in almost every session.';
  }
  if (ex.pattern === 'Cardio') {
    return 'Most days is fine at an easy pace. Keep hard cardio away from heavy leg days.';
  }
  if (['Squat', 'Hinge', 'Horizontal push', 'Horizontal pull', 'Vertical push', 'Vertical pull'].includes(ex.pattern)) {
    return 'For most programs, 1–2 times per week is enough. These are big compound movements, so give them a rest day between sessions.';
  }
  return 'For most programs, 2–3 times per week works well. Leave at least a day between hard sessions for the same muscle.';
}

function angleAnswer(ex: Exercise): { q: string; a: string } {
  switch (ex.pattern) {
    case 'Hinge':
      return {
        q: `Should my back stay flat during the ${ex.name.toLowerCase()}?`,
        a: 'Yes — keep your back flat and your chest up through the whole movement. If you cannot keep it flat, reduce the load or the range.',
      };
    case 'Squat':
      return {
        q: `How deep should I go on the ${ex.name.toLowerCase()}?`,
        a: 'As deep as you can with your heels down and your back flat. Depth matters less than control — never bounce out of the bottom.',
      };
    case 'Horizontal push':
      return {
        q: `How far should I lower the weight on the ${ex.name.toLowerCase()}?`,
        a: 'Lower until your elbows are roughly level with your torso and you feel a stretch across the chest, then press up without bouncing.',
      };
    case 'Vertical push':
      return {
        q: `Should I arch my back on the ${ex.name.toLowerCase()}?`,
        a: 'No — keep your ribs down and your glutes tight, and press straight up. If you need to arch to finish a rep, the weight is too heavy.',
      };
    case 'Horizontal pull':
      return {
        q: `Should I squeeze at the top of the ${ex.name.toLowerCase()}?`,
        a: 'Yes — pause briefly at the top and squeeze your shoulder blades together. That short pause is where much of the back work happens.',
      };
    case 'Vertical pull':
      return {
        q: `What if I cannot do a full rep of the ${ex.name.toLowerCase()}?`,
        a: 'Use an assisted machine, a band, or a lat pulldown to build the same muscles, and work toward full reps over a few weeks.',
      };
    case 'Lunge':
      return {
        q: `Should my front knee go past my toes on the ${ex.name.toLowerCase()}?`,
        a: 'It can travel forward as long as your heel stays down and the knee tracks over the toes. Pain in the knee means shortening the step.',
      };
    case 'Core':
      return {
        q: `How long should I hold the ${ex.name.toLowerCase()}?`,
        a: 'Aim for quality over time — stop the set when your hips sag or your lower back takes over, even if that is sooner than planned.',
      };
    case 'Carry':
      return {
        q: `How heavy should I go on the ${ex.name.toLowerCase()}?`,
        a: 'Heavy enough that your grip is the limiting factor by the end of the walk, but light enough to keep your posture tall throughout.',
      };
    case 'Rotation':
      return {
        q: `Should I move fast on the ${ex.name.toLowerCase()}?`,
        a: 'No — control the twist in both directions. Speed hides weak spots and makes the movement harder on the lower back.',
      };
    case 'Cardio':
      return {
        q: `How hard should the ${ex.name.toLowerCase()} feel?`,
        a: 'At an easy pace you should still be able to hold a conversation. If you cannot talk, slow down.',
      };
    default:
      return {
        q: `What weight should I start with on the ${ex.name.toLowerCase()}?`,
        a: 'A weight you can control through the full range for the target reps with good form. When the top of the rep range feels easy for two sessions in a row, add the smallest step.',
      };
  }
}

export function getFaqs(ex: Exercise): Faq[] {
  const beginnerAnswer =
    ex.level === 'Beginner'
      ? 'Yes — start with a light weight or an easier variation, and focus on form before adding load.'
      : ex.level === 'Intermediate'
        ? 'Yes, as long as you already have the basic movement down. Start light and build up over a few sessions.'
        : 'It is an advanced movement, so build up to it with easier variations first and only add load when the form feels solid.';
  const firstAlt = ex.alternatives.map((s) => getExercise(s)).find(Boolean);
  return [
    { q: `Is the ${ex.name.toLowerCase()} safe for beginners?`, a: beginnerAnswer },
    { q: `How often should I include the ${ex.name.toLowerCase()}?`, a: frequencyAnswer(ex) },
    {
      q: `What can I do instead of the ${ex.name.toLowerCase()}?`,
      a: firstAlt
        ? `The ${firstAlt.name.toLowerCase()} is the closest swap — same movement pattern, so it trains the same muscles. Switching starts a separate progress record.`
        : 'Pick another exercise with the same movement pattern from the library — it will train the same muscles.',
    },
    angleAnswer(ex),
  ];
}

export function getRelatedExercises(ex: Exercise): Exercise[] {
  const scored = EXERCISES.filter((e) => e.slug !== ex.slug).map((e) => {
    let score = 0;
    if (e.pattern === ex.pattern) score += 2;
    if (e.primaryMuscles.some((m) => ex.primaryMuscles.includes(m))) score += 2;
    if (e.secondaryMuscles.some((m) => ex.primaryMuscles.includes(m))) score += 1;
    return { e, score };
  });
  return scored
    .filter((s) => s.score >= 2)
    .sort((a, b) => b.score - a.score || a.e.name.localeCompare(b.e.name))
    .slice(0, 4)
    .map((s) => s.e);
}

export function getExerciseDetail(ex: Exercise): ExerciseDetail {
  return {
    overview: getOverview(ex),
    steps: getHowToSteps(ex),
    tips: ex.dos,
    mistakes: ex.mistakes.map((m) => ({ mistake: m, why: whyItMatters(m) })),
    benefits: BENEFITS_BY_PATTERN[ex.pattern],
    routine: getRoutine(ex),
    roles: getMuscleRoles(ex),
    faqs: getFaqs(ex),
    related: getRelatedExercises(ex),
  };
}

/**
 * Animated GIFs rendered from the live 3D viewer (see scripts/render-gifs.mjs).
 * Empty until a render run succeeds — the detail page shows the live 3D
 * viewer whenever a GIF is not available. The render script appends slugs
 * here after it writes the files.
 */
export const RENDERED_GIF_SLUGS: string[] = ["incline-dumbbell-press","dumbbell-bench-press","dumbbell-shoulder-press","lateral-raise","cable-crossover","rope-pushdown","overhead-triceps-extension","pull-up","barbell-row","wide-grip-lat-pulldown","seated-cable-row","face-pull","barbell-curl","hammer-curl","barbell-squat","romanian-deadlift","bulgarian-split-squat","leg-extension","lying-leg-curl","calf-raise","hanging-leg-raise","overhead-press","barbell-bench-press","cable-chest-fly","dip","skull-crushers","dumbbell-row","close-grip-lat-pulldown","rear-delt-fly","neutral-grip-cable-row","barbell-shrugs","incline-db-curl","cable-crunch","leg-press","hip-thrust","walking-lunge","plank"];

export function gifPathFor(slug: string): string | null {
  return RENDERED_GIF_SLUGS.includes(slug) ? `/gifs/${slug}.gif` : null;
}
