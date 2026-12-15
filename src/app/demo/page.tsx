'use client';

import Image from 'next/image';
import { useStore, activePlan } from '@/lib/store';
import { BtnLink, Card, Chip, PageTitle } from '@/components/ui';
import { SessionCard, sessionImage } from '@/components/SessionCard';
import { ExerciseRow } from '@/components/ExerciseRow';
import { WeekStrip } from '@/components/WeekStrip';
import { deriveWeekSchedule, todayISO, weekStartISO } from '@/lib/domain';
import { getExercise } from '@/data/exercises';
import { getTemplate } from '@/data/templates';
import { PHOTO_CREDITS } from '@/data/exercisePhotos';

/**
 * Sample data: a seeded 6-day PPL example with invented logs, so the real
 * features can be tried. Nothing here is a real person's training, and the
 * shell keeps labelling it as sample data on every app screen.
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
  const durationMin = plan?.templateId ? getTemplate(plan.templateId)?.durationMin : undefined;

  if (!loaded) return <p>Loading sample data…</p>;

  return (
    <div>
      <PageTitle
        title="Sample data — 6-day Push / Pull / Legs"
        sub="Sample data, real features: an example 6-day plan with two weeks of sample logs so you can try logging, meals and progress. Nothing here is a real person’s training, and it stays separate from your own profile."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <Chip tone="good">Sample data — no account</Chip>
        <Chip>{completed} sample completed workouts</Chip>
        <Chip>{partial} partial</Chip>
        <Chip>{state.weightLog.length} sample weigh-ins</Chip>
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
            {todaySession ? ` · ${todaySession.exercises.length} exercises${durationMin ? ` · about ${durationMin} min` : ''}` : ''}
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
            durationMin
              ? { label: 'About', value: `${durationMin} min` }
              : { label: 'Warm-up sets', value: String(todaySession.exercises.reduce((n, pe) => n + pe.warmupSets, 0)) },
          ]}
          primaries={[...new Set(todaySession.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.primaryMuscles ?? []))]}
          secondaries={[...new Set(todaySession.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.secondaryMuscles ?? []))]}
          actions={
            <>
              <BtnLink href="/today">Open Today and start the workout</BtnLink>
              <BtnLink href="/plans" variant="secondary">See all plans</BtnLink>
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
        <h2 className="text-lg font-bold">What the sample data includes</h2>
        <div className="relative mt-3 h-44 overflow-hidden rounded-xl">
          <Image src="/meal-healthy.jpg" alt={PHOTO_CREDITS.find((photo) => photo.localPath === '/meal-healthy.jpg')?.alt ?? ''} fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
        </div>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[#172B29]/80">
          <li>A full PPL week with example targets, plus two weeks of sample logged sets and a skipped day.</li>
          <li>The sample logs put dumbbell bench press at the top of its rep range in two sessions, so starting that workout shows the progression suggestion in the logger.</li>
          <li>A sample meal week with South Asian recipes, and a sample weight log with 7-day averages.</li>
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <BtnLink href="/progress" variant="secondary">View progress</BtnLink>
          <BtnLink href="/meals" variant="secondary">View meals</BtnLink>
          <BtnLink href="/onboarding">Set up my own plan</BtnLink>
        </div>
      </Card>

      <p className="text-sm text-[#172B29]/60">
        The sample data lives only in this browser. Clear it any time from Settings → Privacy.
      </p>
    </div>
  );
}
