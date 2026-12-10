import Link from 'next/link';
import { Btn } from '@/components/ui';

const WEEK = [
  { day: 'Sat', label: 'Push A' },
  { day: 'Sun', label: 'Pull A' },
  { day: 'Mon', label: 'Legs A' },
  { day: 'Tue', label: 'Push B' },
  { day: 'Wed', label: 'Pull B' },
  { day: 'Thu', label: 'Legs B' },
  { day: 'Fri', label: 'Rest' },
];

export default function LandingPage() {
  return (
    <div>
      <header className="flex items-center justify-between py-2">
        <span className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#133632] text-lg font-bold text-[#C9F477]" aria-hidden="true">
            W
          </span>
          <span className="text-lg font-bold">Workout Planner</span>
        </span>
        <nav className="flex gap-2" aria-label="Public">
          <Link href="/demo" className="flex min-h-[44px] items-center rounded-xl px-3 font-semibold text-[#133632] hover:bg-[#e6efe9]">
            View demo
          </Link>
          <Link href="/sign-in" className="flex min-h-[44px] items-center rounded-xl bg-[#133632] px-4 font-semibold text-white">
            Sign in
          </Link>
        </nav>
      </header>

      <section className="mt-8 rounded-3xl bg-[#133632] p-6 text-white sm:p-10">
        <h1 className="max-w-2xl text-4xl leading-tight font-bold sm:text-5xl">
          Choose a plan. Log every set. See progress.
        </h1>
        <p className="mt-4 max-w-xl text-lg text-white/80">
          Pick a training plan that fits the days you actually have, record what really happened in
          the gym, plan meals with reviewed recipes, and watch your streak grow. No sign-in needed
          to look around.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/demo">
            <Btn className="!bg-[#C9F477] !text-[#133632] hover:!bg-[#b8e866]">Try the public demo</Btn>
          </Link>
          <Link href="/onboarding">
            <Btn variant="secondary" className="!border-white/40 !bg-transparent !text-white hover:!bg-white/10">
              Set up my plan
            </Btn>
          </Link>
        </div>
        <p className="mt-4 text-sm text-white/60">
          Adults 18+. Your data stays on your device in this release — export or delete it any time.
        </p>
      </section>

      <section className="mt-10" aria-labelledby="week-heading">
        <h2 id="week-heading" className="text-2xl font-bold">
          The example week — Push / Pull / Legs, 6 days
        </h2>
        <p className="mt-1 text-[#172B29]/70">
          Saturday to Thursday training, Friday rest. Every day is yours to change: turn any day
          off or back on and the plan adapts.
        </p>
        <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-2">
          {WEEK.map((d) => (
            <div
              key={d.day}
              className={`rounded-xl border p-2 text-center sm:p-3 ${
                d.label === 'Rest' ? 'border-[#CBDAD2] bg-white' : 'border-[#133632] bg-[#C9F477]/40'
              }`}
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-70 sm:text-xs">{d.day}</p>
              <p className="mt-1 text-sm font-bold sm:text-base">{d.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-[#172B29]/60">
          Only have 3 days? The same plan runs Push / Pull / Legs across those 3 days instead.
        </p>
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-3" aria-label="What you get">
        {[
          {
            title: 'Training plans that fit',
            body: 'Full Body, Upper/Lower, Push/Pull/Legs and muscle splits — or build your own. Days are fully dynamic: any weekday can be training, rest, active recovery or unscheduled.',
          },
          {
            title: 'A logger built for the gym floor',
            body: 'One-handed set entry, copy-previous values, a rest timer that survives screen lock, and progression suggestions only after two full top-of-range sessions.',
          },
          {
            title: 'Meals and progress, honestly counted',
            body: 'Reviewed recipes including South Asian meals, allergen exclusions that actually exclude, planned vs eaten totals, streaks and adherence that treat rest days as neutral.',
          },
        ].map((f) => (
          <article key={f.title} className="rounded-2xl border border-[#CBDAD2] bg-white p-5">
            <h3 className="text-lg font-bold">{f.title}</h3>
            <p className="mt-2 text-[#172B29]/70">{f.body}</p>
          </article>
        ))}
      </section>

      <section className="mt-10 rounded-2xl border border-[#CBDAD2] bg-white p-6">
        <h2 className="text-xl font-bold">How it works</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[#172B29]/80">
          <li>
            <strong className="text-[#172B29]">Preview the demo</strong> — see a real plan, a logged
            workout and a meal week without signing in.
          </li>
          <li>
            <strong className="text-[#172B29]">Set up in six steps</strong> — goal, training days and
            equipment, optional measurements, food preferences, then a preview before you activate.
          </li>
          <li>
            <strong className="text-[#172B29]">Train, log, eat, repeat</strong> — Today tells you what
            is due; Progress shows streaks, volume and records.
          </li>
        </ol>
        <div className="mt-5">
          <Link href="/demo">
            <Btn>Open the demo</Btn>
          </Link>
        </div>
      </section>

      <footer className="mt-10 flex flex-wrap gap-4 border-t border-[#CBDAD2] pt-4 text-sm text-[#172B29]/60">
        <Link href="/privacy" className="underline">Privacy</Link>
        <Link href="/terms" className="underline">Terms</Link>
        <Link href="/exercises" className="underline">Exercise library</Link>
        <span>Workout Planner v1 — demo data is stored only on this device.</span>
      </footer>
    </div>
  );
}
