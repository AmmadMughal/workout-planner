'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useStore, activePlan } from '@/lib/store';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';
import { SessionCard, sessionImage } from '@/components/SessionCard';
import { ExerciseRow } from '@/components/ExerciseRow';
import { WeekStrip } from '@/components/WeekStrip';
import { deriveWeekSchedule, todayISO, weekStartISO } from '@/lib/domain';
import { getExercise } from '@/data/exercises';

/**
 * Public demo: the seeded 6-day PPL example with a logged history.
 * No sign-in required. Everything shown here is the demo account's data.
 */
export default function DemoPage() {
  const { state, loaded } = useStore();
  const plan = activePlan(state);
  const today = todayISO();
  const weekStart = weekStartISO(today, state.profile.weekStart);
  const schedule = plan
    ? deriveWeekSchedule(plan, weekStart, { overrides: state.overrides, skips: state.skips, pauses: state.pauses })
    : [];
  const todayEntry = schedule.find((d) => d.date === today);
  const todaySession = plan?.sessions.find((s) => s.label === todayEntry?.sessionLabel);
  const completed = state.sessions.filter((s) => s.status === 'completed').length;
  const partial = state.sessions.filter((s) => s.status === 'partial').length;

  if (!loaded) return <p>Loading demo…</p>;

  return (
    <div>
      <PageTitle
        title="Public demo — 6-day Push / Pull / Legs"
        sub="This is a real, working example with two weeks of logged history. Try it, then sign in locally or start your own setup — the demo data is separate from yours."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Chip tone="good">Demo mode — no sign-in</Chip>
        <Chip>{completed} completed workouts</Chip>
        <Chip>{partial} partial</Chip>
        <Chip>{state.weightLog.length} weigh-ins</Chip>
      </div>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">This week</h2>
        <p className="mb-3 text-sm text-[#172B29]/70">
          Saturday–Thursday training, Friday planned rest. Turn any day on or off in Plan.
        </p>
        <WeekStrip schedule={schedule} today={today} />
        {todayEntry?.type === 'rest' ? (
          <p className="mt-3 rounded-xl bg-[#e6efe9] p-3 text-sm font-semibold">Today is a planned rest day. Recovery counts too.</p>
        ) : (
          <p className="mt-3 text-sm">
            Today: <strong>{todayEntry?.sessionLabel ?? '—'}</strong>
            {todaySession ? ` · ${todaySession.exercises.length} exercises · approx. 60 min` : ''}
          </p>
        )}
      </Card>

      {todaySession && (
        <SessionCard
          title={todaySession.label}
          image={sessionImage(todaySession.label)}
          imageAlt={`${todaySession.label} — training photo`}
          status="target"
          stats={[
            { label: 'Exercises', value: String(todaySession.exercises.length) },
            { label: 'Working sets', value: String(todaySession.exercises.reduce((n, pe) => n + pe.workingSets, 0)) },
            { label: 'Approx', value: `${Math.round(todaySession.exercises.length * 9)} min` },
          ]}
          primaries={[...new Set(todaySession.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.primaryMuscles ?? []))]}
          secondaries={[...new Set(todaySession.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.secondaryMuscles ?? []))]}
          actions={
            <>
              <Link href="/today">
                <Btn>Open Today and start the workout</Btn>
              </Link>
              <Link href="/plans">
                <Btn variant="secondary">See all plans</Btn>
              </Link>
            </>
          }
        >
          <ul className="space-y-2">
            {todaySession.exercises.map((pe) => (
              <ExerciseRow key={pe.id} slug={pe.exerciseSlug} target={pe} />
            ))}
          </ul>
        </SessionCard>
      )}

      <Card className="mb-4">
        <h2 className="text-lg font-bold">What the demo includes</h2>
        <div className="relative mt-3 h-44 overflow-hidden rounded-xl">
          <Image src="/meal-healthy.jpg" alt="Healthy high-protein meal bowl from the demo meal week" fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
        </div>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[#172B29]/80">
          <li>A full PPL week with targets, plus 2 weeks of logged sets and a skipped day.</li>
          <li>Progression demo: dumbbell bench press hit the top of its rep range twice — see the suggestion on Progress.</li>
          <li>A starter meal week with South Asian recipes, and a weight log with 7-day averages.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/progress">
            <Btn variant="secondary">View progress</Btn>
          </Link>
          <Link href="/meals">
            <Btn variant="secondary">View meals</Btn>
          </Link>
          <Link href="/onboarding">
            <Btn>Set up my own plan</Btn>
          </Link>
        </div>
      </Card>

      <p className="text-sm text-[#172B29]/60">
        Demo data lives only in this browser (localStorage, key <code>wp:v1:demo</code>). Clear it any
        time from Settings → Privacy.
      </p>
    </div>
  );
}
