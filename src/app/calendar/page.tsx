'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore, activePlan } from '@/lib/store';
import { Btn, BtnLink, Card, Chip, Field, PageTitle, inputCls } from '@/components/ui';
import { addDaysISO, buildDayRecords, formatDateLong, todayISO, uid } from '@/lib/domain';
import { WEEKDAYS } from '@/lib/types';
import type { DayRecord } from '@/lib/domain';
import type { DayType, SkipReason } from '@/lib/types';
import { isValidISODate } from '@/lib/security';

const SKIP_REASONS: SkipReason[] = ['Illness', 'Injury or pain', 'Travel', 'Work or family', 'Low energy', 'Gym closed', 'Other'];

function monthDays(year: number, month: number): string[] {
  const first = new Date(year, month, 1);
  const days: string[] = [];
  const startOffset = (first.getDay() + 6) % 7; // Monday-first
  for (let i = 0; i < startOffset; i++) days.push('');
  const len = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= len; d++) {
    days.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return days;
}

const STATUS_LABEL: Record<string, string> = {
  completed: 'Completed', partial: 'Partial', skipped: 'Skipped', missed: 'Missed',
  upcoming: 'Upcoming', scheduled: 'Due today', rest: 'Planned rest', recovery: 'Recovery',
  unscheduled: 'Unscheduled', paused: 'Paused',
};

/* A 7-column month on a 320px phone gives each day ~38px, so cells show a
   short status there; the full wording returns from sm up and is always in
   the cell's accessible name and the selected-day card below. */
const STATUS_SHORT: Record<string, string> = {
  completed: 'Done', partial: 'Part', skipped: 'Skip', missed: 'Miss',
  upcoming: 'Soon', scheduled: 'Due', rest: 'Rest', recovery: 'Recov.',
  unscheduled: 'Off', paused: 'Pause',
};

export default function CalendarPage() {
  const { state, update } = useStore();
  const plan = activePlan(state);
  const today = todayISO();
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selected, setSelected] = useState<string>(today);
  const [skipOpen, setSkipOpen] = useState(false);
  const [moveDate, setMoveDate] = useState('');
  const [moveWarning, setMoveWarning] = useState('');
  const [pauseFrom, setPauseFrom] = useState('');
  const [pauseThrough, setPauseThrough] = useState('');

  const days = monthDays(cursor.year, cursor.month);
  const firstDay = days.find((d) => d !== '') ?? today;
  const lastDay = [...days].reverse().find((d) => d !== '') ?? today;

  // Day records for the visible month (cheap to recompute; ~31 rows).
  const records = buildDayRecords(plan, state.sessions, state.skips, state.pauses, state.overrides, firstDay, lastDay, today);
  const byDate = new Map(records.map((r) => [r.date, r]));
  const selectedRecord: DayRecord | undefined = byDate.get(selected);
  const selectedSession = state.sessions.find((s) => s.localDate === selected && s.status !== 'abandoned');
  const pauseCovering = state.pauses.find((p) => selected >= p.fromDate && selected <= p.throughDate);

  const monthName = new Date(cursor.year, cursor.month, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const shiftMonth = (n: number) => {
    const d = new Date(cursor.year, cursor.month + n, 1);
    setCursor({ year: d.getFullYear(), month: d.getMonth() });
  };

  const skip = (reason: SkipReason) => {
    update((prev) => ({ ...prev, skips: { ...prev.skips, [selected]: reason } }));
    setSkipOpen(false);
  };

  const requestMove = () => {
    if (!isValidISODate(moveDate) || !selectedRecord) return;
    const target = byDate.get(moveDate);
    const targetType: DayType | undefined = target?.type;
    if (targetType === 'rest') {
      setMoveWarning(`Warning: ${formatDateLong(moveDate)} is a planned rest day you chose. Moving here replaces that rest day.`);
    } else {
      setMoveWarning('');
      confirmMove();
    }
  };

  const confirmMove = () => {
    if (!isValidISODate(moveDate) || !selectedRecord) return;
    const target = byDate.get(moveDate);
    const isSwap = target?.type === 'training' && target.sessionLabel;
    update((prev) => {
      const overrides = { ...prev.overrides };
      if (isSwap) {
        // Swap: exchange the two session labels.
        overrides[moveDate] = { movedLabel: selectedRecord.sessionLabel, movedPlanDayId: null, sourceDate: selected, kind: 'swap' };
        overrides[selected] = { movedLabel: target!.sessionLabel, movedPlanDayId: null, sourceDate: moveDate, kind: 'swap' };
      } else {
        overrides[moveDate] = { movedLabel: selectedRecord.sessionLabel, movedPlanDayId: null, sourceDate: selected, kind: 'move' };
        overrides[selected] = { movedLabel: null, movedPlanDayId: null, sourceDate: selected, kind: 'move' };
      }
      return { ...prev, overrides };
    });
    setMoveWarning('');
    setMoveDate('');
  };

  const addPause = () => {
    if (!isValidISODate(pauseFrom) || !isValidISODate(pauseThrough) || pauseThrough < pauseFrom) return;
    update((prev) => ({
      ...prev,
      pauses: [...prev.pauses, { id: uid(), fromDate: pauseFrom, throughDate: pauseThrough }],
    }));
    setPauseFrom('');
    setPauseThrough('');
  };

  const removePause = (id: string) => {
    update((prev) => ({ ...prev, pauses: prev.pauses.filter((p) => p.id !== id) }));
  };

  const exemptCount = plan
    ? records.filter((r) => r.type === 'training' && state.pauses.some((p) => r.date >= p.fromDate && r.date <= p.throughDate)).length
    : 0;

  return (
    <div>
      <PageTitle title="Calendar" sub="Planned activity, recorded results, or both — each day stays visible. Past, started and completed dates keep what actually happened." />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Btn variant="secondary" onClick={() => shiftMonth(-1)}>← Previous</Btn>
        <h2 className="order-first w-full text-center text-lg font-bold min-[480px]:order-none min-[480px]:w-auto">{monthName}</h2>
        <Btn variant="secondary" onClick={() => shiftMonth(1)}>Next →</Btn>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-[#172B29]/60 sm:text-xs sm:tracking-wide [&>*]:min-w-0">
        {WEEKDAYS.map((d) => <div key={d.iso} className="py-1">{d.short}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1 [&>*]:min-w-0" role="grid" aria-label={monthName}>
        {days.map((date, i) => {
          if (!date) return <div key={`blank-${i}`} />;
          const r = byDate.get(date);
          const isToday = date === today;
          const isSelected = date === selected;
          const tone =
            r?.status === 'completed' ? 'bg-[#C9F477] border-[#133632]'
            : r?.status === 'partial' ? 'bg-amber-100 border-amber-400'
            : r?.status === 'missed' || r?.status === 'skipped' ? 'bg-red-50 border-red-300'
            : r?.type === 'training' ? 'bg-white border-[#133632]'
            : 'bg-white border-[#CBDAD2]';
          return (
            <button
              key={date}
              type="button"
              onClick={() => setSelected(date)}
              aria-label={`${formatDateLong(date)}: ${r ? STATUS_LABEL[r.status] : ''}${r?.sessionLabel ? `, ${r.sessionLabel}` : ''}`}
              className={`flex min-h-[68px] min-w-0 flex-col items-start rounded-xl border p-1 text-left sm:p-1.5 ${tone} ${isToday ? 'ring-2 ring-[#133632]' : ''} ${isSelected ? 'outline-2 outline-[#C9F477]' : ''}`}
            >
              <span className="text-sm font-bold">{Number(date.slice(8))}</span>
              <span className="max-w-full text-[10px] leading-tight min-[360px]:text-[11px]">
                {(r?.sessionLabel ?? (r?.type === 'rest' ? 'Rest' : r?.type === 'recovery' ? 'Recovery' : '')).split(' — ')[0]}
              </span>
              <span className="max-w-full text-[10px] font-semibold leading-tight min-[360px]:text-[11px] sm:hidden">{r ? STATUS_SHORT[r.status] : ''}</span>
              <span className="hidden max-w-full text-[11px] font-semibold leading-tight sm:block">{r ? STATUS_LABEL[r.status] : ''}</span>
            </button>
          );
        })}
      </div>

      {selectedRecord && (
        <Card className="mt-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-xl font-bold">{formatDateLong(selected)}</h2>
              <p className="text-sm text-[#172B29]/70">
                {STATUS_LABEL[selectedRecord.status]}
                {selectedRecord.sessionLabel ? ` · ${selectedRecord.sessionLabel}` : ''}
                {pauseCovering ? ' · inside a pause you set' : ''}
              </p>
            </div>
            <Chip tone={selectedRecord.status === 'completed' ? 'good' : selectedRecord.status === 'missed' || selectedRecord.status === 'skipped' ? 'bad' : 'default'}>
              {STATUS_LABEL[selectedRecord.status]}
            </Chip>
          </div>

          {selectedSession && (
            <p className="mt-2 text-sm">
              Session: <Link href={`/workouts/${selectedSession.id}`} className="font-semibold text-[#133632] underline">{selectedSession.planDayLabel} — {selectedSession.status === 'in_progress' ? 'in progress' : selectedSession.status}</Link>
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {selectedRecord.type === 'training' && !selectedSession && selected >= today && (
              <BtnLink href="/today">Open Today to start</BtnLink>
            )}
            {selectedRecord.type === 'training' && !selectedSession && selected >= today && (
              <Btn variant="secondary" onClick={() => setSkipOpen((v) => !v)}>Skip with reason</Btn>
            )}
          </div>

          {skipOpen && (
            <div className="mt-3 rounded-xl border border-[#CBDAD2] p-3">
              <p className="text-sm font-semibold">Skip with a reason (stored only in this browser)</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SKIP_REASONS.map((r) => (
                  <button key={r} type="button" onClick={() => skip(r)} className="min-h-[44px] rounded-full border border-[#CBDAD2] bg-white px-3 text-sm font-semibold hover:bg-[#F7FAF7]">{r}</button>
                ))}
              </div>
            </div>
          )}

          {selectedRecord.type === 'training' && !selectedSession && selected >= today && (
            <div className="mt-4 rounded-xl border border-[#CBDAD2] p-3">
              <p className="text-sm font-semibold">Move or swap this session (once)</p>
              <p className="text-sm text-[#172B29]/60">Move to a free or unscheduled date, or swap with another training session.</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input type="date" value={moveDate} min={today} onChange={(e) => setMoveDate(e.target.value)} className={`${inputCls} sm:w-auto`} aria-label="Move to date" />
                <Btn variant="secondary" disabled={!moveDate} onClick={requestMove}>Move / swap</Btn>
              </div>
              {moveWarning && (
                <div className="mt-3 rounded-xl bg-amber-50 p-3">
                  <p className="text-sm font-semibold text-amber-900">{moveWarning}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Btn onClick={confirmMove}>Move anyway</Btn>
                    <Btn variant="secondary" onClick={() => { setMoveWarning(''); setMoveDate(''); }}>Keep rest day</Btn>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      <Card className="mt-4">
        <h2 className="text-lg font-bold">Pause or holiday</h2>
        <p className="text-sm text-[#172B29]/70">
          Training dates inside a pause do not count as due. Completed and started dates stay as they were.
          {exemptCount > 0 ? ` ${exemptCount} training date${exemptCount === 1 ? '' : 's'} currently exempt in this view.` : ''}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Field label="From">
            <input type="date" value={pauseFrom} onChange={(e) => setPauseFrom(e.target.value)} className={inputCls} />
          </Field>
          <Field label="Through">
            <input type="date" value={pauseThrough} onChange={(e) => setPauseThrough(e.target.value)} className={inputCls} />
          </Field>
          <div className="flex items-end">
            <Btn variant="secondary" disabled={!pauseFrom || !pauseThrough || pauseThrough < pauseFrom} onClick={addPause}>Add pause</Btn>
          </div>
        </div>
        {state.pauses.length > 0 && (
          <ul className="mt-3 space-y-2">
            {state.pauses.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CBDAD2] p-3 text-sm">
                <span>
                  Paused <strong>{formatDateLong(p.fromDate)}</strong> to <strong>{formatDateLong(p.throughDate)}</strong> · back on {formatDateLong(addDaysISO(p.throughDate, 1))}
                </span>
                <Btn variant="ghost" onClick={() => removePause(p.id)}>Remove</Btn>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="mt-4 text-sm text-[#172B29]/60">
        At local midnight, an unstarted due date becomes missed and an unfinished logged session shows as
        partial in history. An extra session logged on any date counts as activity, not as a planned workout.
      </p>
    </div>
  );
}
