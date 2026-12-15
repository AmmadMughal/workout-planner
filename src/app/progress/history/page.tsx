'use client';

import Link from 'next/link';
import { useStore } from '@/lib/store';
import { Btn, BtnLink, Card, Chip, PageTitle } from '@/components/ui';
import { countWorkingSets, sessionVolumeKg, diffDaysISO, formatDateLong, todayISO } from '@/lib/domain';
import { getExercise } from '@/data/exercises';

export default function HistoryPage() {
  const { state, update } = useStore();
  const today = todayISO();
  const sessions = [...state.sessions].sort((a, b) => (a.localDate < b.localDate ? 1 : -1));
  const food = [...state.foodLog].sort((a, b) => (a.date < b.date ? 1 : -1));

  const deleteSession = (id: string) => {
    update((prev) => ({ ...prev, sessions: prev.sessions.filter((s) => s.id !== id) }));
  };

  return (
    <div>
      <PageTitle title="History" sub="Workout sessions, food log and measurements. Records from the last 7 days can be edited or deleted; older records stay visible." />
      <div className="mb-4">
        <BtnLink href="/progress" variant="secondary">← Back to Progress</BtnLink>
      </div>

      <h2 className="mb-3 text-lg font-bold">Workout sessions</h2>
      {sessions.length === 0 && <p className="text-[#172B29]/60">No sessions yet.</p>}
      <div className="space-y-3">
        {sessions.map((s) => {
          const editable = diffDaysISO(s.localDate, today) <= 7;
          return (
            <Card key={s.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <Link href={`/workouts/${s.id}`} className="text-lg font-bold text-[#133632] underline-offset-2 hover:underline">
                    {s.planDayLabel}
                  </Link>
                  <p className="text-sm text-[#172B29]/60">
                    {formatDateLong(s.localDate)} · {countWorkingSets(s)} working sets · {sessionVolumeKg(s, getExercise).toLocaleString()} kg volume
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Chip tone={s.status === 'completed' ? 'good' : s.status === 'partial' ? 'warn' : 'default'}>{s.status === 'in_progress' ? 'In progress' : s.status.charAt(0).toUpperCase() + s.status.slice(1)}</Chip>
                  {editable && (
                    <button
                      type="button"
                      aria-label={`Delete session ${s.planDayLabel} on ${s.localDate}`}
                      onClick={() => { if (window.confirm('Delete this session and its sets? This cannot be undone.')) deleteSession(s.id); }}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-red-300 text-red-800"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
              {!editable && <p className="mt-1 text-xs text-[#172B29]/50">Older than 7 days, so it can no longer be deleted here.</p>}
            </Card>
          );
        })}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">Food log</h2>
      {food.length === 0 && <p className="text-[#172B29]/60">Nothing logged yet.</p>}
      <div className="space-y-2">
        {food.map((e) => (
          <Card key={e.id}>
            <div className="flex items-center justify-between gap-2 text-sm">
              <div className="min-w-0">
                <span className="font-semibold capitalize">{e.slot}: </span>
                {e.recipeId ? (
                  <Link href={`/meals/recipes/${e.recipeId}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">{e.label}</Link>
                ) : (
                  <span className="font-semibold">{e.label}</span>
                )}
                <span className="text-[#172B29]/60"> · {formatDateLong(e.date)} · {e.servings} serving{e.servings === 1 ? '' : 's'}</span>
              </div>
              <button
                type="button"
                aria-label={`Remove food log entry ${e.label}`}
                onClick={() => update((prev) => ({ ...prev, foodLog: prev.foodLog.filter((x) => x.id !== e.id) }))}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-red-300 text-red-800"
              >
                ✕
              </button>
            </div>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-bold">Measurements</h2>
      {state.weightLog.length === 0 && <p className="text-[#172B29]/60">No weigh-ins yet.</p>}
      <Card>
        <ul className="space-y-1 text-sm">
          {[...state.weightLog].sort((a, b) => (a.date < b.date ? 1 : -1)).map((w) => (
            <li key={w.date} className="flex justify-between gap-2 border-b border-[#CBDAD2]/60 pb-1 last:border-0">
              <span>{formatDateLong(w.date)}</span>
              <span className="tabular-nums">{w.kg} kg</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
