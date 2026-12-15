'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore, activePlan } from '@/lib/store';
import { Btn, BtnLink, Card, Chip, EmptyState, PageTitle } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { DayTabPills } from '@/components/DayTabPills';
import { EmptyArt } from '@/components/Illustrations';
import { AnimatedCounter, StreakFlame } from '@/components/Engagement';
import { addDaysISO, buildDayRecords, computeCurrentStreak, countWorkingSets, deriveWeekSchedule, formatDateLong, todayISO, uid, weekStartISO } from '@/lib/domain';
import { getExercise } from '@/data/exercises';
import { getRecipe } from '@/data/recipes';
import { getTemplate, templateMode } from '@/data/templates';
import { ModeToggle } from '@/components/ModeToggle';
import { SessionCard, sessionImage } from '@/components/SessionCard';
import { ExerciseRow } from '@/components/ExerciseRow';
import type { SkipReason, WorkoutSession } from '@/lib/types';
import { Suspense } from 'react';
import { safeISODate } from '@/lib/security';

const SKIP_REASONS: SkipReason[] = ['Illness', 'Injury or pain', 'Travel', 'Work or family', 'Low energy', 'Gym closed', 'Other'];

function TodayInner() {
  const { state, update } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const today = todayISO();
  const viewDate = safeISODate(searchParams.get('date'), today);
  const plan = activePlan(state);
  const weekStart = weekStartISO(viewDate, state.profile.weekStart);
  const schedule = plan
    ? deriveWeekSchedule(plan, weekStart, { overrides: state.overrides, skips: state.skips, pauses: state.pauses })
    : [];
  const dayEntry = schedule.find((d) => d.date === viewDate);
  const isToday = viewDate === today;
  const [skipOpen, setSkipOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState('');
  const [moveWarning, setMoveWarning] = useState('');

  const openSession = useMemo(
    () => state.sessions.find((s) => s.status === 'in_progress'),
    [state.sessions],
  );
  const daySession = state.sessions.find((s) => s.localDate === viewDate && s.status !== 'abandoned');
  const sessionDef = plan?.sessions.find((s) => s.label === dayEntry?.sessionLabel);
  const mealsToday = state.mealPlan[viewDate];

  const streakRecords = plan
    ? buildDayRecords(plan, state.sessions, state.skips, state.pauses, state.overrides, addDaysISO(today, -89), today, today)
    : [];
  const currentStreak = computeCurrentStreak(streakRecords, today);
  const weekStart7 = addDaysISO(today, -6);
  const weekSessions = state.sessions.filter((s) => s.localDate >= weekStart7 && s.localDate <= today);
  const weekSets = weekSessions.reduce((n, s) => n + countWorkingSets(s), 0);

  const startWorkout = (label: string, planDayId: string | null) => {
    const def = plan?.sessions.find((s) => s.id === planDayId) ?? plan?.sessions.find((s) => s.label === label);
    if (!def) return;
    const session: WorkoutSession = {
      id: uid(),
      localDate: viewDate,
      planDayId: def.id,
      planDayLabel: def.label,
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      endedAt: null,
      exercises: def.exercises.map((pe, i) => ({
        id: uid(),
        exerciseSlug: pe.exerciseSlug,
        position: i + 1,
        target: { ...pe },
        state: 'queued' as const,
        sets: [],
      })),
      version: 1,
    };
    update((prev) => ({ ...prev, sessions: [...prev.sessions, session] }));
    router.push(`/workouts/${session.id}`);
  };

  const startAdHoc = () => {
    const session: WorkoutSession = {
      id: uid(),
      localDate: viewDate,
      planDayId: null,
      planDayLabel: 'Free workout',
      status: 'in_progress',
      startedAt: new Date().toISOString(),
      endedAt: null,
      exercises: [],
      version: 1,
    };
    update((prev) => ({ ...prev, sessions: [...prev.sessions, session] }));
    router.push(`/workouts/${session.id}`);
  };

  const skipToday = (reason: SkipReason) => {
    update((prev) => ({ ...prev, skips: { ...prev.skips, [viewDate]: reason } }));
    setSkipOpen(false);
  };

  const requestMove = (targetDate: string) => {
    const target = schedule.find((d) => d.date === targetDate) ?? null;
    const targetType = target ? plan?.weekdayMap[target.isoDay] : undefined;
    if (targetType === 'rest') {
      setMoveWarning(
        `Warning: ${formatDateLong(targetDate)} is a planned rest day you chose. Moving this session there replaces your rest day.`,
      );
    } else {
      setMoveWarning('');
      confirmMove(targetDate);
    }
    setMoveTarget(targetDate);
  };

  const confirmMove = (targetDate: string) => {
    if (!dayEntry?.sessionLabel) return;
    update((prev) => ({
      ...prev,
      overrides: {
        ...prev.overrides,
        [targetDate]: { movedLabel: dayEntry.sessionLabel, movedPlanDayId: dayEntry.planDayId, sourceDate: viewDate, kind: 'move' },
        [viewDate]: { movedLabel: null, movedPlanDayId: null, sourceDate: viewDate, kind: 'move' },
      },
    }));
    setMoveWarning('');
    router.push(`/today?date=${targetDate}`);
  };

  const moveOptions = schedule
    .filter((d) => d.date !== viewDate && d.type !== 'training')
    .slice(0, 7);

  return (
    <div>
      <PageTitle
        title={isToday ? 'Today' : formatDateLong(viewDate)}
        sub={isToday ? formatDateLong(today) : `${formatDateLong(viewDate)} · ${viewDate < today ? 'past' : 'upcoming'}`}
      />

      <DayTabPills viewDate={viewDate} />

      <div className="mb-4">
        <ModeToggle
          value={state.profile.gymMode}
          onChange={(m) => update((prev) => ({ ...prev, profile: { ...prev.profile, gymMode: m } }))}
        />
      </div>

      {plan?.templateId && getTemplate(plan.templateId) && templateMode(getTemplate(plan.templateId)!) === 'gym' && state.profile.gymMode === 'home' && (
        <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          You are in Home mode but this plan needs gym equipment. Switch to a Home plan in{' '}
          <Link href="/plans" className="underline">Plans</Link> — the Home PPL has the same sessions with home swaps.
        </p>
      )}

      {openSession && openSession.localDate !== viewDate && (
        <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          You have an open workout from {formatDateLong(openSession.localDate)} ({openSession.planDayLabel}).{' '}
          <Link href={`/workouts/${openSession.id}`} className="underline">Resume it</Link> before starting another.
        </p>
      )}

      <Card className="mb-4">
        <WeekStrip schedule={schedule} today={today} />
        <p className="mt-2 text-sm text-[#172B29]/60">
          Your week, your days: training days show the session, rest days read “Planned rest”. Tap a day to view it.
        </p>
      </Card>

      {plan && (
        <Card className="mb-4">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <StreakFlame count={currentStreak} />
            <div>
              <p className="text-sm font-semibold text-[#172B29]/60">Working sets, last 7 days</p>
              <p className="text-2xl font-bold"><AnimatedCounter value={weekSets} /></p>
            </div>
            <div>
              <p className="text-sm font-semibold text-[#172B29]/60">Workouts completed</p>
              <p className="text-2xl font-bold">
                <AnimatedCounter value={state.sessions.filter((s) => s.status === 'completed').length} />
              </p>
            </div>
            <Link href="/progress" className="ml-auto text-sm font-semibold text-[#133632] underline">View progress</Link>
          </div>
        </Card>
      )}

      {!plan && (
        <EmptyState
          title="No active plan yet"
          body="Choose a template or build a custom plan — or browse the library without one."
          art={<EmptyArt variant="workout" />}
          action={
            <BtnLink href="/onboarding">Set up my plan</BtnLink>
          }
        />
      )}

      {plan && dayEntry && dayEntry.type === 'rest' && (
        <Card className="mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold">Planned rest</h2>
            <Chip>Rest day</Chip>
          </div>
          <p className="mt-2 text-lg font-semibold text-[#133632]">Nothing to make up. Rest is part of the plan.</p>
          <p className="mt-1 text-[#172B29]/70">
            Nothing is due today. Rest days are neutral — they never break your streak and never count
            against adherence. Light movement is fine if you want it.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#172B29]/80">
            <li>An easy walk, if you enjoy it. There is no step target.</li>
            <li>Use the spare time to prep meals for the week ahead, if that helps.</li>
            <li>Sleep enough — many adults need somewhere around 7–9 hours.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn variant="secondary" onClick={startAdHoc}>Log an extra workout</Btn>
            <BtnLink href="/meals" variant="secondary">Plan meals</BtnLink>
            <BtnLink href="/progress" variant="secondary">View progress</BtnLink>
          </div>
          {dayEntry.paused && <p className="mt-3 text-sm font-semibold text-amber-800">This date is inside a pause you set.</p>}
        </Card>
      )}

      {plan && dayEntry && dayEntry.type === 'recovery' && (
        <Card className="mb-4">
          <h2 className="text-xl font-bold">Active recovery</h2>
          <p className="mt-2 text-[#172B29]/70">
            Light movement only — a walk, easy cycling or mobility. Mark it done below if you do it; it
            stays optional and never counts as a missed workout.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn variant="secondary" onClick={startAdHoc}>Log a light session</Btn>
            <BtnLink href="/exercises" variant="secondary">Mobility exercises</BtnLink>
          </div>
        </Card>
      )}

      {plan && dayEntry && dayEntry.type === 'training' && sessionDef && (
        <SessionCard
          title={dayEntry.sessionLabel ?? 'Training'}
          image={sessionImage(dayEntry.sessionLabel ?? '')}
          imageAlt={`${dayEntry.sessionLabel ?? 'Training session'} — training photo`}
          status={daySession?.status === 'completed' ? 'completed' : daySession?.status === 'partial' ? 'partial' : 'due'}
          stats={[
            { label: 'Exercises', value: String(sessionDef.exercises.length) },
            { label: 'Working sets', value: String(sessionDef.exercises.reduce((n, pe) => n + pe.workingSets, 0)) },
            plan.templateId && getTemplate(plan.templateId)
              ? { label: 'About', value: `${getTemplate(plan.templateId)!.durationMin} min` }
              : { label: 'Warm-up sets', value: String(sessionDef.exercises.reduce((n, pe) => n + pe.warmupSets, 0)) },
          ]}
          doneSets={daySession ? daySession.exercises.reduce((n, e) => n + e.sets.length, 0) : 0}
          totalSets={sessionDef.exercises.reduce((n, pe) => n + pe.workingSets, 0)}
          primaries={[...new Set(sessionDef.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.primaryMuscles ?? []))]}
          secondaries={[...new Set(sessionDef.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.secondaryMuscles ?? []))]}
          note={[dayEntry.overridden ? 'moved from another day' : '', dayEntry.skipped ? 'skipped' : ''].filter(Boolean).join(' · ') || undefined}
          actions={
            <>
              {daySession && daySession.status === 'in_progress' ? (
                <BtnLink href={`/workouts/${daySession.id}`}>Resume workout</BtnLink>
              ) : daySession?.status === 'completed' || daySession?.status === 'partial' ? (
                <BtnLink href={`/workouts/${daySession.id}`} variant="secondary">View session</BtnLink>
              ) : (
                <Btn
                  disabled={Boolean(openSession)}
                  onClick={() => startWorkout(dayEntry.sessionLabel ?? '', dayEntry.planDayId)}
                >
                  Start workout
                </Btn>
              )}
              {!daySession && (
                <>
                  <Btn variant="secondary" onClick={() => setSkipOpen((v) => !v)}>Skip today</Btn>
                  <Btn variant="secondary" onClick={startAdHoc}>Free workout</Btn>
                </>
              )}
            </>
          }
        >
          <p className="text-sm text-[#172B29]/70">
            Loads are in kilograms. A template load you have not logged yet is only an example —
            choose a load you can control for the rep range.
          </p>
          <ul className="space-y-2">
            {sessionDef.exercises.map((pe) => {
              const ex = getExercise(pe.exerciseSlug);
              const prev = state.sessions
                .filter((s) => s.status === 'completed')
                .flatMap((s) => s.exercises)
                .filter((e) => e.exerciseSlug === pe.exerciseSlug)
                .at(-1);
              const prevLoad = prev?.sets.find((s) => s.kind === 'working')?.loadKg;
              const done = daySession?.exercises.find((e) => e.exerciseSlug === pe.exerciseSlug)?.sets.length;
              return (
                <ExerciseRow
                  key={pe.id}
                  slug={pe.exerciseSlug}
                  exercise={ex}
                  target={pe}
                  previousLoadKg={prevLoad}
                  doneSets={done}
                />
              );
            })}
          </ul>

          {skipOpen && (
            <div className="mt-4 rounded-xl border border-[#CBDAD2] p-3">
              <p className="text-sm font-semibold">Skip with a reason (kept private)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKIP_REASONS.map((r) => (
                  <button key={r} type="button" onClick={() => skipToday(r)} className="min-h-[44px] rounded-full border border-[#CBDAD2] bg-white px-3 text-sm font-semibold hover:bg-[#F7FAF7]">
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}

          {moveOptions.length > 0 && !daySession && (
            <div className="mt-4 rounded-xl border border-[#CBDAD2] p-3">
              <p className="text-sm font-semibold">Move this session to a free day</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {moveOptions.map((d) => (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => requestMove(d.date)}
                    className="min-h-[44px] rounded-full border border-[#CBDAD2] bg-white px-3 text-sm font-semibold hover:bg-[#F7FAF7]"
                  >
                    {formatDateLong(d.date)} ({d.type === 'rest' ? 'Planned rest' : d.type === 'recovery' ? 'Active recovery' : 'Unscheduled'})
                  </button>
                ))}
              </div>
              {moveWarning && (
                <div className="mt-3 rounded-xl bg-amber-50 p-3">
                  <p className="text-sm font-semibold text-amber-900">{moveWarning}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Btn onClick={() => confirmMove(moveTarget)}>Move anyway</Btn>
                    <Btn variant="secondary" onClick={() => { setMoveWarning(''); setMoveTarget(''); }}>Keep rest day</Btn>
                  </div>
                </div>
              )}
            </div>
          )}
        </SessionCard>
      )}

      {plan && dayEntry && dayEntry.type === 'unscheduled' && (
        <Card className="mb-4">
          <h2 className="text-xl font-bold">Unscheduled day</h2>
          <p className="mt-2 text-[#172B29]/70">Nothing is planned. You can still log an extra session or plan meals.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn onClick={startAdHoc}>Log an extra workout</Btn>
            <BtnLink href="/plans" variant="secondary">Edit schedule</BtnLink>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="min-w-0 text-lg font-bold">Meals {isToday ? 'today' : `on ${formatDateLong(viewDate)}`}</h2>
          <Link href={`/meals?date=${viewDate}`} className="text-sm font-semibold text-[#133632] underline">View plan</Link>
        </div>
        {mealsToday ? (
          <ul className="mt-2 space-y-1 text-[#172B29]/80">
            {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((slot) => {
              const items = mealsToday[slot] ?? [];
              if (items.length === 0) return null;
              return (
                <li key={slot} className="capitalize">
                  <strong>{slot}:</strong>{' '}
                  {items.map((m) => m.customLabel ?? getRecipe(m.recipeId ?? '')?.name ?? 'Planned meal').join(', ')}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-[#172B29]/60">No meals planned for this day yet.</p>
        )}
        <p className="mt-3 text-sm">
          <Link href={`/calendar?date=${viewDate}`} className="font-semibold text-[#133632] underline">Open calendar</Link>
          {' · '}
          <Link href="/progress" className="font-semibold text-[#133632] underline">Progress</Link>
        </p>
      </Card>

      <div className="mt-4 flex flex-wrap justify-between gap-2">
        <BtnLink href={`/today?date=${addDaysISO(viewDate, -1)}`} variant="secondary">← Previous day</BtnLink>
        <BtnLink href={`/today?date=${addDaysISO(viewDate, 1)}`} variant="secondary">Next day →</BtnLink>
      </div>
    </div>
  );
}

export default function TodayPage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <TodayInner />
    </Suspense>
  );
}
