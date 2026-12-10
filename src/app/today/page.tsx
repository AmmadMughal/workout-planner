'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useStore, activePlan } from '@/lib/store';
import { Btn, Card, Chip, EmptyState, PageTitle } from '@/components/ui';
import { WeekStrip } from '@/components/WeekStrip';
import { addDaysISO, deriveWeekSchedule, formatDateLong, todayISO, uid, weekStartISO } from '@/lib/domain';
import { getExercise } from '@/data/exercises';
import type { SkipReason, WorkoutSession } from '@/lib/types';
import { Suspense } from 'react';

const SKIP_REASONS: SkipReason[] = ['Illness', 'Injury or pain', 'Travel', 'Work or family', 'Low energy', 'Gym closed', 'Other'];

function TodayInner() {
  const { state, update } = useStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const today = todayISO();
  const viewDate = searchParams.get('date') ?? today;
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
        `Warning: ${targetDate} is a planned rest day you chose. Moving this session there replaces your rest day.`,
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

      {!plan && (
        <EmptyState
          title="No active plan yet"
          body="Choose a template or build a custom plan — or browse the library without one."
          action={
            <Link href="/onboarding">
              <Btn>Set up my plan</Btn>
            </Link>
          }
        />
      )}

      {plan && dayEntry && dayEntry.type === 'rest' && (
        <Card className="mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold">Planned rest</h2>
            <Chip>Rest day</Chip>
          </div>
          <p className="mt-2 text-[#172B29]/70">
            Nothing is due today. Rest days are neutral — they never break your streak and never count
            against adherence. Light movement is fine if you want it.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn variant="secondary" onClick={startAdHoc}>Log an extra workout</Btn>
            <Link href="/meals"><Btn variant="secondary">Plan meals</Btn></Link>
            <Link href="/progress"><Btn variant="secondary">View progress</Btn></Link>
          </div>
          {dayEntry.paused && <p className="mt-3 text-sm font-semibold text-amber-800">This date is inside a pause window.</p>}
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
            <Link href="/exercises"><Btn variant="secondary">Mobility exercises</Btn></Link>
          </div>
        </Card>
      )}

      {plan && dayEntry && dayEntry.type === 'training' && sessionDef && (
        <Card className="mb-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold">{dayEntry.sessionLabel}</h2>
              <p className="text-sm text-[#172B29]/70">
                {sessionDef.exercises.length} exercises · approx. {Math.round(sessionDef.exercises.length * 9)} min
                {dayEntry.overridden ? ' · moved from another day' : ''}
                {dayEntry.skipped ? ' · skipped' : ''}
              </p>
            </div>
            {daySession?.status === 'completed' ? <Chip tone="good">Completed</Chip> : daySession?.status === 'partial' ? <Chip tone="warn">Partial</Chip> : <Chip tone="accent">Due</Chip>}
          </div>

          <ul className="mt-3 space-y-2">
            {sessionDef.exercises.map((pe) => {
              const ex = getExercise(pe.exerciseSlug);
              const prev = state.sessions
                .filter((s) => s.status === 'completed')
                .flatMap((s) => s.exercises)
                .filter((e) => e.exerciseSlug === pe.exerciseSlug)
                .at(-1);
              const prevLoad = prev?.sets.find((s) => s.kind === 'working')?.loadKg;
              return (
                <li key={pe.id} className="flex items-center justify-between gap-2 border-b border-[#CBDAD2]/60 pb-2 last:border-0">
                  <div>
                    <Link href={`/exercises/${pe.exerciseSlug}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">
                      {ex?.name ?? pe.exerciseSlug}
                    </Link>
                    <p className="text-sm text-[#172B29]/60">
                      Target {pe.workingSets} × {pe.repsMin}–{pe.repsMax}
                      {pe.loadKg ? ` · ${pe.loadKg} kg${pe.loadBasis === 'per-hand' ? ' per hand' : ''}` : ''}
                      {prevLoad ? ` · Previous ${prevLoad} kg` : ''}
                    </p>
                  </div>
                  <Link href={`/exercises/${pe.exerciseSlug}`} className="shrink-0 text-sm font-semibold text-[#133632] underline">
                    View technique
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-wrap gap-2">
            {daySession && daySession.status === 'in_progress' ? (
              <Link href={`/workouts/${daySession.id}`}><Btn>Resume workout</Btn></Link>
            ) : daySession?.status === 'completed' || daySession?.status === 'partial' ? (
              <Link href={`/workouts/${daySession.id}`}><Btn variant="secondary">View session</Btn></Link>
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
          </div>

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
                    {d.date} ({d.type === 'rest' ? 'Planned rest' : d.type})
                  </button>
                ))}
              </div>
              {moveWarning && (
                <div className="mt-3 rounded-xl bg-amber-50 p-3">
                  <p className="text-sm font-semibold text-amber-900">{moveWarning}</p>
                  <div className="mt-2 flex gap-2">
                    <Btn onClick={() => confirmMove(moveTarget)}>Move anyway</Btn>
                    <Btn variant="secondary" onClick={() => { setMoveWarning(''); setMoveTarget(''); }}>Keep rest day</Btn>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {plan && dayEntry && dayEntry.type === 'unscheduled' && (
        <Card className="mb-4">
          <h2 className="text-xl font-bold">Unscheduled day</h2>
          <p className="mt-2 text-[#172B29]/70">Nothing is planned. You can still log an extra session or plan meals.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Btn onClick={startAdHoc}>Log an extra workout</Btn>
            <Link href="/plans"><Btn variant="secondary">Edit schedule</Btn></Link>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Meals {isToday ? 'today' : `on ${viewDate}`}</h2>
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
                  {items.map((m) => m.customLabel ?? getExercise(m.recipeId ?? '')?.name ?? m.recipeId).join(', ')}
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

      <div className="mt-4 flex justify-between">
        <Link href={`/today?date=${addDaysISO(viewDate, -1)}`}><Btn variant="secondary">← Previous day</Btn></Link>
        <Link href={`/today?date=${addDaysISO(viewDate, 1)}`}><Btn variant="secondary">Next day →</Btn></Link>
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
