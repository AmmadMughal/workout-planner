import { Card } from './ui';
import { useStore } from '@/lib/store';

/**
 * Guidance that ships with the 6-day PPL template, written in our own words.
 * Training rules and the sample nutrition note are general guidance and an
 * example only — never a prescription.
 */

export function PplHeroStats() {
  const stats = [
    { value: '6', label: 'training days' },
    { value: 'Fri', label: 'off — full rest' },
    { value: '60–70', label: 'min per session' },
    { value: '2', label: 'top sessions before more load' },
  ];
  return (
    <dl className="mb-4 flex flex-wrap gap-2" aria-label="Plan at a glance">
      {stats.map((s) => (
        <div
          key={s.label}
          className="animate-fade-up rounded-2xl border border-[#CBDAD2] bg-white px-4 py-3 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
        >
          <dt className="sr-only">{s.label}</dt>
          <dd className="text-2xl font-bold text-[#133632]">{s.value}</dd>
          <dd className="text-[13px] font-semibold text-[#172B29]/60">{s.label}</dd>
        </div>
      ))}
    </dl>
  );
}

const RULES = [
  {
    title: 'Add weight when you earn it',
    body: 'When you hit the top of the rep range on every working set of an exercise in two sessions, the logger suggests the smallest step up — about 2.5 kg on a barbell. One good day is not enough, and you can always decline. If you miss reps, repeat the same load.',
  },
  {
    title: 'Rest by lift size',
    body: 'Take 2–3 minutes between heavy compound sets and 60–90 seconds between isolation sets. Rushing heavy sets costs reps; resting long on curls wastes time.',
  },
  {
    title: 'Stop before failure',
    body: 'Finish most working sets 1–2 reps short of failure. Grinding every set to the limit makes the next session worse, not better.',
  },
  {
    title: 'Warm up every session',
    body: 'Start with 5–10 minutes of easy movement, then a few lighter sets of the first lift before the working weight. Never open a session at full load.',
  },
  {
    title: 'Keep extra cardio easy',
    body: 'An easy walk on rest days, if you enjoy it, is plenty alongside six lifting days. There is no step target here, and hard conditioning on top of this plan mostly eats into recovery.',
  },
  {
    title: 'Sleep enough',
    body: 'Recovery happens between sessions, and many adults need somewhere around 7–9 hours of sleep. Short sleep often shows up as stalled lifts first.',
  },
  {
    title: 'Check progress every 2 weeks',
    body: 'Take progress photos every two weeks in the same light and pose, and compare them with your log. The scale and the mirror move on different schedules.',
  },
];

export function TrainingRules() {
  return (
    <Card className="mb-4">
      <h2 className="text-lg font-bold">Training rules</h2>
      <p className="mt-1 text-sm text-[#172B29]/60">
        General guidance that ships with this template, not coaching or medical advice. Stop and get advice if something hurts.
      </p>
      <ol className="mt-3 space-y-3">
        {RULES.map((r, i) => (
          <li key={r.title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#133632] text-sm font-bold text-[#C9F477]"
            >
              {i + 1}
            </span>
            <div>
              <p className="font-bold">{r.title}</p>
              <p className="text-sm text-[#172B29]/70">{r.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

export function FuelItRight() {
  const { state } = useStore();
  const hideCalories = state.profile.hideCalories;
  return (
    <Card className="mb-4">
      <h2 className="text-lg font-bold">Fuel it right — an example, not a prescription</h2>
      <p className="mt-1 text-sm text-[#172B29]/70">
        {hideCalories
          ? 'One example day of ordinary meals, with the numbers hidden because you asked for that in Settings. '
          : 'Example only: one day of about 1,650 kcal and 140–150 g protein. That is not a target for you. '}
        Your needs depend on body size, activity and health, and this app does not calculate them —
        a dietitian can.
      </p>
      <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#172B29]/80">
        <li>
          <strong>In that example,</strong> protein comes from eggs, daal, chicken, yoghurt and roti
          across the day rather than one large meal.
        </li>
        <li>
          <strong>Before heavy days:</strong> some people like fruit half an hour or so before a Legs
          or Push session.
        </li>
        <li>
          <strong>The example dinner</strong> is one small roti (about 40 g) with daal or sabzi. Eat
          the amount that suits you.
        </li>
        <li>
          <strong>Lifts dropping?</strong> Food, sleep and total training load are all worth looking
          at before cutting anything. Persistent fatigue is a reason to talk to a professional.
        </li>
        <li>
          <strong>Aching joints?</strong> An easier week can help, but pain that keeps coming back
          deserves proper advice rather than another training tweak.
        </li>
      </ul>
      <p className="mt-3 text-sm">
        Plan your own meals in <a href="/meals" className="font-semibold text-[#133632] underline">Meals</a> —
        the planner separates what you plan from what you actually eat.
      </p>
    </Card>
  );
}
