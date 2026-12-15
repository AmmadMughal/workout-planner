'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore, activePlan } from '@/lib/store';
import { Btn, BtnLink, Card, EmptyState, Field, PageTitle, inputCls } from '@/components/ui';
import { AnimatedCounter, ProgressRing, StreakFlame } from '@/components/Engagement';
import { EmptyArt } from '@/components/Illustrations';
import {
  addDaysISO,
  buildDayRecords,
  computeAdherence,
  computeCurrentStreak,
  computeLongestStreak,
  countWorkingSets,
  formatDateLong,
  formatDateShort,
  sessionVolumeKg,
  sevenDayAverages,
  todayISO,
} from '@/lib/domain';
import { getExercise } from '@/data/exercises';

function BarChart({ data, label }: { data: { label: string; value: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div>
      <div className="flex h-32 items-end gap-1" role="img" aria-label={`${label}: ${data.map((d) => `${d.label} ${d.value}`).join(', ')}`}>
        {data.map((d) => (
          <div key={d.label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="text-xs font-bold tabular-nums">{d.value}</span>
            <div className="chart-bar w-full rounded-t-md animate-bar-grow" style={{ height: `${Math.max(4, (d.value / max) * 96)}px` }} />
            <span className="max-w-full text-center text-[11px] leading-tight text-[#172B29]/60">{d.label}</span>
          </div>
        ))}
      </div>
      <table className="mt-3 w-full text-sm">
        <caption className="sr-only">{label} — values by period</caption>
        <thead>
          <tr className="text-left text-[#172B29]/60">
            <th className="py-1">Period</th>
            <th className="py-1 text-right">Value</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label} className="border-t border-[#CBDAD2]/60">
              <td className="py-1">{d.label}</td>
              <td className="py-1 text-right tabular-nums">{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ProgressPage() {
  const { state, update } = useStore();
  const plan = activePlan(state);
  const today = todayISO();
  const [weightRange, setWeightRange] = useState<7 | 30 | 90>(30);
  const [weightInput, setWeightInput] = useState('');
  const [trendSlug, setTrendSlug] = useState('dumbbell-bench-press');

  const rangeStart = addDaysISO(today, -89);
  const records = useMemo(
    () => buildDayRecords(plan, state.sessions, state.skips, state.pauses, state.overrides, rangeStart, today, today),
    [plan, state.sessions, state.skips, state.pauses, state.overrides, rangeStart, today],
  );
  const adherence = computeAdherence(records, today);
  const currentStreak = computeCurrentStreak(records, today);
  const longest = computeLongestStreak(records);

  const thisWeekStart = addDaysISO(today, -6);
  const weekSessions = state.sessions.filter((s) => s.localDate >= thisWeekStart && s.localDate <= today);
  const weekCompleted = weekSessions.filter((s) => s.status === 'completed').length;
  const weekSets = weekSessions.reduce((n, s) => n + countWorkingSets(s), 0);
  const weekVolume = weekSessions.reduce((n, s) => n + sessionVolumeKg(s, getExercise), 0);

  // Weekly workout counts for the last 8 weeks.
  const weeklyCounts = useMemo(() => {
    const out: { label: string; value: number }[] = [];
    for (let w = 7; w >= 0; w--) {
      const end = addDaysISO(today, -w * 7);
      const start = addDaysISO(end, -6);
      const count = state.sessions.filter((s) => s.localDate >= start && s.localDate <= end && s.status === 'completed').length;
      out.push({ label: formatDateShort(start), value: count });
    }
    return out;
  }, [state.sessions, today]);

  const topExercises = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of state.sessions) {
      for (const e of s.exercises) counts.set(e.exerciseSlug, (counts.get(e.exerciseSlug) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [state.sessions]);

  // The trend can only show an exercise that has actually been logged.
  const effectiveTrendSlug = topExercises.some(([slug]) => slug === trendSlug)
    ? trendSlug
    : (topExercises[0]?.[0] ?? trendSlug);

  // Per-exercise trend: best working-set load per week for the chosen exercise.
  const trend = useMemo(() => {
    const out: { label: string; value: number }[] = [];
    for (let w = 5; w >= 0; w--) {
      const end = addDaysISO(today, -w * 7);
      const start = addDaysISO(end, -6);
      const best = Math.max(
        0,
        ...state.sessions
          .filter((s) => s.localDate >= start && s.localDate <= end)
          .flatMap((s) => s.exercises)
          .filter((e) => e.exerciseSlug === effectiveTrendSlug)
          .flatMap((e) => e.sets.filter((set) => set.kind === 'working').map((set) => set.loadKg ?? 0)),
      );
      out.push({ label: formatDateShort(start), value: best });
    }
    return out;
  }, [state.sessions, today, effectiveTrendSlug]);

  const weightEntries = state.weightLog.filter((w) => w.date >= addDaysISO(today, -(weightRange - 1)));
  const averages = sevenDayAverages(weightEntries);
  const latestWeight = state.weightLog.at(-1);

  const addWeight = () => {
    const kg = Number(weightInput);
    if (!kg || kg < 20 || kg > 400) return;
    update((prev) => ({
      ...prev,
      weightLog: [...prev.weightLog.filter((w) => w.date !== today), { date: today, kg }],
    }));
    setWeightInput('');
  };

  return (
    <div>
      <PageTitle title="Progress" sub="Attendance, volume, per-exercise trends and body measurements. Rest days are neutral — they never break a streak." />
      <div className="mb-4 flex flex-wrap gap-2">
        <BtnLink href="/progress/history" variant="secondary">Workout &amp; food history</BtnLink>
        <BtnLink href="/calendar" variant="secondary">Calendar</BtnLink>
      </div>

      {state.sessions.length === 0 ? (
        <div className="mb-4">
          <EmptyState
            title="No workouts logged yet"
            body="Streaks, adherence, volume and per-exercise trends appear here after your first logged session. You can still add a weigh-in below."
            art={<EmptyArt variant="progress" />}
            action={<BtnLink href="/today">Go to Today</BtnLink>}
          />
        </div>
      ) : (
        <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-sm font-semibold text-[#172B29]/60">Current streak</p>
          <p className="mt-1"><StreakFlame count={currentStreak} /></p>
          <p className="mt-2 text-sm text-[#172B29]/60">Consecutive completed training days. Rest, recovery and paused days are neutral; partial, skipped or missed days break the run.</p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-[#172B29]/60">Longest streak</p>
          <p className="text-3xl font-bold tabular-nums"><AnimatedCounter value={longest.length} /> <span className="text-base font-semibold">workout{longest.length === 1 ? '' : 's'}</span></p>
          <p className="text-sm text-[#172B29]/60">
            {longest.startDate && longest.endDate ? `${formatDateLong(longest.startDate)} to ${formatDateLong(longest.endDate)}` : 'No completed training days yet.'}
          </p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-[#172B29]/60">Adherence (last 90 days)</p>
          {adherence.rate === null ? (
            <p className="text-3xl font-bold tabular-nums">—</p>
          ) : (
            <div className="mt-1">
              <ProgressRing
                value={adherence.rate}
                label="Adherence"
                sub={`${adherence.completed} completed of ${adherence.eligible} due training days${adherence.partial ? ` · ${adherence.partial} partial` : ''}${adherence.skipped ? ` · ${adherence.skipped} skipped` : ''}${adherence.missed ? ` · ${adherence.missed} missed` : ''}`}
              />
            </div>
          )}
          {adherence.rate === null && (
            <p className="text-sm text-[#172B29]/60">No due dates in this period.</p>
          )}
        </Card>
      </div>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-sm font-semibold text-[#172B29]/60">Last 7 days</p>
          <p className="text-2xl font-bold tabular-nums"><AnimatedCounter value={weekCompleted} /> workouts</p>
          <p className="text-sm text-[#172B29]/60"><AnimatedCounter value={weekSets} /> working sets · {weekVolume.toLocaleString()} kg volume</p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-[#172B29]/60">All time</p>
          <p className="text-2xl font-bold tabular-nums"><AnimatedCounter value={state.sessions.filter((s) => s.status === 'completed').length} /> completed</p>
          <p className="text-sm text-[#172B29]/60"><AnimatedCounter value={state.sessions.reduce((n, s) => n + countWorkingSets(s), 0)} /> working sets logged</p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-[#172B29]/60">Latest weight</p>
          <p className="text-2xl font-bold tabular-nums">
            {latestWeight ? `${latestWeight.kg} kg` : '—'}
          </p>
          <p className="text-sm text-[#172B29]/60">{latestWeight ? `on ${formatDateLong(latestWeight.date)}` : 'Add a weigh-in below.'}</p>
        </Card>
      </div>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Workouts per week — last 8 weeks</h2>
        <BarChart data={weeklyCounts} label="Completed workouts per week" />
      </Card>

      {topExercises.length > 0 && (
      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Per-exercise trend — best working load (kg)</h2>
          <select value={effectiveTrendSlug} onChange={(e) => setTrendSlug(e.target.value)} className={inputCls} aria-label="Choose exercise for trend">
            {topExercises.map(([slug]) => {
              const ex = getExercise(slug);
              return <option key={slug} value={slug}>{ex?.name ?? slug}</option>;
            })}
          </select>
        </div>
        <p className="text-sm text-[#172B29]/60">The same exercise each week, in kilograms, warm-ups excluded. Per-hand and total loads are not mixed for you — log them the same way each time.</p>
        <BarChart data={trend} label={`Best working load for ${getExercise(effectiveTrendSlug)?.name ?? effectiveTrendSlug}`} />
        <p className="mt-2 text-sm">
          <Link href={`/exercises/${effectiveTrendSlug}`} className="font-semibold text-[#133632] underline">Open {getExercise(effectiveTrendSlug)?.name ?? effectiveTrendSlug} in the library</Link>
        </p>
      </Card>
      )}
        </>
      )}

      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Weight log</h2>
          <div className="flex gap-1" role="group" aria-label="Weight range">
            {([7, 30, 90] as const).map((r) => (
              <button key={r} type="button" aria-pressed={weightRange === r} onClick={() => setWeightRange(r)} className={`min-h-[44px] rounded-full border px-3 text-sm font-semibold ${weightRange === r ? 'border-[#133632] bg-[#133632] text-white' : 'border-[#CBDAD2] bg-white'}`}>
                {r}d
              </button>
            ))}
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Field label="Log today's weight (kg)">
            <input type="number" min={20} max={400} step={0.1} value={weightInput} onChange={(e) => setWeightInput(e.target.value)} placeholder="e.g. 70.0" className={inputCls} />
          </Field>
          <Btn onClick={addWeight} disabled={!weightInput}>Save weigh-in</Btn>
        </div>
        {weightEntries.length === 0 ? (
          <div className="mt-3">
            <EmptyArt variant="progress" />
            <p className="mt-2 text-center text-sm text-[#172B29]/60">No weigh-ins in this range.</p>
          </div>
        ) : (
          <>
            <table className="mt-3 w-full text-sm">
              <thead>
                <tr className="text-left text-[#172B29]/60">
                  <th className="py-1">Date</th>
                  <th className="py-1 text-right">Weight (kg)</th>
                  <th className="py-1 text-right">7-day avg</th>
                </tr>
              </thead>
              <tbody>
                {weightEntries.map((w) => {
                  const avg = averages.find((a) => a.date === w.date);
                  return (
                    <tr key={w.date} className="border-t border-[#CBDAD2]/60">
                      <td className="py-1">{formatDateLong(w.date)}</td>
                      <td className="py-1 text-right tabular-nums">{w.kg}</td>
                      <td className="py-1 text-right tabular-nums">{avg ? `${avg.avgKg} (${avg.count} readings)` : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-[#172B29]/60">Seven-day averages appear only when at least 3 measurements exist in the window. Missing dates show as gaps.</p>
          </>
        )}
      </Card>

      {topExercises.length > 0 && (
      <Card>
        <h2 className="text-lg font-bold">Most-logged exercises</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {topExercises.map(([slug, count]) => (
            <li key={slug} className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 border-b border-[#CBDAD2]/60 pb-1 last:border-0">
              <Link href={`/exercises/${slug}`} className="flex min-h-[44px] min-w-0 items-center font-semibold text-[#133632] underline-offset-2 hover:underline">{getExercise(slug)?.name ?? slug}</Link>
              <span className="tabular-nums text-[#172B29]/60">{count} session{count === 1 ? '' : 's'}</span>
            </li>
          ))}
        </ul>
      </Card>
      )}
    </div>
  );
}
