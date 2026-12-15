'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useStore, applyWeekdayMapToPlan, activePlan } from '@/lib/store';
import { Btn, BtnLink, Card, Chip, Field, PageTitle, inputCls } from '@/components/ui';
import { DayTypePicker } from '@/components/DayTypePicker';
import { addDaysISO, deriveWeekSchedule, templateFits, todayISO, uid, weekStartISO } from '@/lib/domain';
import { TEMPLATES, getTemplate } from '@/data/templates';
import { EXERCISES, getExercise, searchExercises } from '@/data/exercises';
import { filterExercisesForMode } from '@/lib/homeGym';
import type { PlanDay, PlanDayExercise, UserPlan, WeekdayMap } from '@/lib/types';
import { trainingDayCount } from '@/lib/types';

import { boundedFormNumber, draftStorageKey, isValidISODate, legacyDraftStorageKey, parseStoredDraft } from '@/lib/security';

export default function PlanEditPage() {
  const params = useParams();
  const planId = String(params.id);
  const { state, update } = useStore();
  const router = useRouter();
  const plan = state.plans.find((p) => p.id === planId) ?? activePlan(state);
  const template = plan?.templateId ? getTemplate(plan.templateId) : undefined;

  const [weekdayMap, setWeekdayMap] = useState<WeekdayMap | null>(null);
  const [sessions, setSessions] = useState<PlanDay[] | null>(null);
  const [effectiveFrom, setEffectiveFrom] = useState(addDaysISO(todayISO(), 1));
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);
  const [draftFailed, setDraftFailed] = useState(false);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [addSearch, setAddSearch] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load the autosaved draft (or the plan's values) the first time this plan renders.
  // React-endorsed "adjust state during render" pattern — the draft is read once per plan.
  const [draftLoadedFor, setDraftLoadedFor] = useState<string | null>(null);
  if (plan && draftLoadedFor !== plan.id) {
    setDraftLoadedFor(plan.id);
    let loaded = null as ReturnType<typeof parseStoredDraft>;
    try {
      // Account-scoped, allowlist-sanitized; a valid legacy draft for this
      // profile's own plan is adopted once. Corrupt drafts fall back.
      loaded =
        parseStoredDraft(window.localStorage.getItem(draftStorageKey(state.accountId, plan.id))) ??
        parseStoredDraft(window.localStorage.getItem(legacyDraftStorageKey(plan.id)));
    } catch {
      // corrupted draft — fall back to the plan
    }
    setWeekdayMap(loaded?.weekdayMap ?? plan.weekdayMap);
    setSessions(loaded?.sessions ?? plan.sessions);
    if (loaded) setDraftSavedAt(loaded.savedAt);
  }

  // Draft autosave (debounced).
  useEffect(() => {
    if (!plan || !weekdayMap || !sessions) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      try {
        const savedAt = new Date().toISOString();
        window.localStorage.setItem(draftStorageKey(state.accountId, plan.id), JSON.stringify({ weekdayMap, sessions, savedAt }));
        window.localStorage.removeItem(legacyDraftStorageKey(plan.id));
        setDraftSavedAt(savedAt);
        setDraftFailed(false);
      } catch {
        // Say so rather than leaving an old "autosaved" time on screen.
        setDraftFailed(true);
      }
    }, 600);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [weekdayMap, sessions, plan, state.accountId]);

  const daysOn = weekdayMap ? trainingDayCount(weekdayMap) : 0;
  const fitIssue = template && weekdayMap ? (templateFits(template, daysOn) ? null : `${template.name} needs ${template.minDays}–${template.maxDays} training days — you have ${daysOn} on.`) : null;
  const alternatives = useMemo(
    () => (weekdayMap ? TEMPLATES.filter((t) => t.id !== template?.id && templateFits(t, daysOn)) : []),
    [weekdayMap, template, daysOn],
  );

  // Affected dates preview: next 7 days from the effective date, old vs new.
  const affected = useMemo(() => {
    if (!plan || !weekdayMap || !sessions) return [];
    const oldWeek = deriveWeekSchedule(plan, weekStartISO(effectiveFrom, state.profile.weekStart), {
      overrides: state.overrides, skips: state.skips, pauses: state.pauses,
    });
    const nextPlan: UserPlan = { ...plan, weekdayMap, sessions };
    const newWeek = deriveWeekSchedule(nextPlan, weekStartISO(effectiveFrom, state.profile.weekStart), {
      overrides: state.overrides, skips: state.skips, pauses: state.pauses,
    });
    return oldWeek.map((o, i) => ({ date: o.date, oldLabel: o.type === 'training' ? o.sessionLabel : o.type, newLabel: newWeek[i].type === 'training' ? newWeek[i].sessionLabel : newWeek[i].type, changed: o.type !== newWeek[i].type || o.sessionLabel !== newWeek[i].sessionLabel }));
  }, [plan, weekdayMap, sessions, effectiveFrom, state]);

  if (!plan || !weekdayMap || !sessions) return <p>Loading plan…</p>;

  const updateExercise = (dayId: string, exId: string, patch: Partial<PlanDayExercise>) => {
    setSessions((prev) =>
      (prev ?? []).map((d) =>
        d.id === dayId ? { ...d, exercises: d.exercises.map((e) => (e.id === exId ? { ...e, ...patch } : e)) } : d,
      ),
    );
  };
  const removeExercise = (dayId: string, exId: string) => {
    setSessions((prev) =>
      (prev ?? []).map((d) => (d.id === dayId ? { ...d, exercises: d.exercises.filter((e) => e.id !== exId) } : d)),
    );
  };
  const moveExercise = (dayId: string, exId: string, dir: -1 | 1) => {
    setSessions((prev) =>
      (prev ?? []).map((d) => {
        if (d.id !== dayId) return d;
        const list = [...d.exercises];
        const i = list.findIndex((e) => e.id === exId);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= list.length) return d;
        [list[i], list[j]] = [list[j], list[i]];
        return { ...d, exercises: list };
      }),
    );
  };
  const replaceExercise = (dayId: string, exId: string, newSlug: string) => {
    const ex = getExercise(newSlug);
    if (!ex) return;
    setSessions((prev) =>
      (prev ?? []).map((d) =>
        d.id === dayId
          ? { ...d, exercises: d.exercises.map((e) => (e.id === exId ? { ...e, exerciseSlug: newSlug, loadBasis: ex.loadBasis } : e)) }
          : d,
      ),
    );
  };
  const addExerciseToDay = (dayId: string, slug: string) => {
    const ex = getExercise(slug);
    if (!ex) return;
    const item: PlanDayExercise = {
      id: uid(), exerciseSlug: slug, warmupSets: 1, workingSets: 3, repsMin: 8, repsMax: 12,
      restSeconds: 90, loadBasis: ex.loadBasis, required: true,
    };
    setSessions((prev) => (prev ?? []).map((d) => (d.id === dayId ? { ...d, exercises: [...d.exercises, item] } : d)));
    setAddSearch('');
  };
  const renameDay = (dayId: string, label: string) => {
    setSessions((prev) => (prev ?? []).map((d) => (d.id === dayId ? { ...d, label } : d)));
  };

  const publish = () => {
    if (!weekdayMap || !sessions || !isValidISODate(effectiveFrom)) return;
    const next = applyWeekdayMapToPlan(plan, weekdayMap, effectiveFrom);
    next.sessions = sessions;
    update((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === plan.id ? next : p)),
    }));
    try {
      window.localStorage.removeItem(draftStorageKey(state.accountId, plan.id));
      window.localStorage.removeItem(legacyDraftStorageKey(plan.id));
    } catch {
      // ignore
    }
    router.push(`/plans/${plan.id}`);
  };

  const searchResults = addSearch.trim()
    ? filterExercisesForMode(searchExercises(addSearch), state.profile.gymMode).slice(0, 8)
    : [];

  return (
    <div>
      <PageTitle title={`Edit — ${plan.name}`} sub="Change any day, session or exercise. Drafts save in this browser when it allows storage; Review & save applies them from the date you choose." />
      {draftFailed ? (
        <p role="alert" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          This browser refused to store the draft, so these edits are only in this tab. Review and
          save them, or export your data, before closing it.
        </p>
      ) : draftSavedAt ? (
        <p className="mb-3 text-sm text-[#172B29]/60">Draft saved in this browser at {new Date(draftSavedAt).toLocaleTimeString()}.</p>
      ) : null}

      <h2 className="mb-2 text-lg font-bold">1 · Your week</h2>
      <DayTypePicker value={weekdayMap} onChange={setWeekdayMap} />
      <p className="mt-2 text-sm">
        {daysOn} training day{daysOn === 1 ? '' : 's'} on.
        {fitIssue ? (
          <span className="font-semibold text-amber-800"> {fitIssue}</span>
        ) : (
          <span className="text-[#172B29]/60"> This template fits your days.</span>
        )}
      </p>
      {fitIssue && alternatives.length > 0 && (
        <Card className="mt-3">
          <h3 className="font-bold">Compatible alternatives for {daysOn} day{daysOn === 1 ? '' : 's'}</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {alternatives.map((t) => (
              <li key={t.id}>
                <Link href={`/plans/template/${t.id}`} className="font-semibold text-[#133632] underline">{t.name}</Link>
                {' '}— {t.minDays === t.maxDays ? `${t.minDays} days/week` : `${t.minDays}–${t.maxDays} days/week`} · about {t.durationMin} min
              </li>
            ))}
          </ul>
        </Card>
      )}

      <h2 className="mb-2 mt-6 text-lg font-bold">2 · Sessions</h2>
      <p className="mb-3 text-sm text-[#172B29]/60">
        Sessions spread across your training days in order. Open a day to edit its exercises — add,
        reorder with the move buttons, replace with an alternative, or change sets, reps and rest.
      </p>
      <div className="space-y-3">
        {sessions.map((day, di) => {
          const open = openDay === day.id;
          return (
            <Card key={day.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <input
                    value={day.label}
                    maxLength={200}
                    onChange={(e) => renameDay(day.id, e.target.value)}
                    aria-label={`Session ${di + 1} label`}
                    className="min-h-[44px] w-full max-w-64 rounded-lg border border-transparent bg-transparent px-2 py-1 text-lg font-bold hover:border-[#CBDAD2] focus:border-[#133632]"
                  />
                  <p className="text-sm text-[#172B29]/60">{day.exercises.length} exercises</p>
                </div>
                <Btn variant="secondary" onClick={() => setOpenDay(open ? null : day.id)}>
                  {open ? 'Close' : 'Edit day'}
                </Btn>
              </div>
              {open && (
                <div className="mt-3 space-y-3 border-t border-[#CBDAD2] pt-3">
                  {day.exercises.map((pe, ei) => {
                    const ex = getExercise(pe.exerciseSlug);
                    const alts = ex?.alternatives.map((s) => getExercise(s)).filter(Boolean) ?? [];
                    return (
                      <div key={pe.id} className="rounded-xl border border-[#CBDAD2] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Link href={`/exercises/${pe.exerciseSlug}`} className="flex min-h-[44px] min-w-0 flex-1 items-center font-semibold text-[#133632] underline-offset-2 hover:underline">
                            {ex?.name ?? pe.exerciseSlug}
                          </Link>
                          <div className="flex gap-1">
                            <button type="button" aria-label="Move exercise up" disabled={ei === 0} onClick={() => moveExercise(day.id, pe.id, -1)} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#CBDAD2] disabled:opacity-40">↑</button>
                            <button type="button" aria-label="Move exercise down" disabled={ei === day.exercises.length - 1} onClick={() => moveExercise(day.id, pe.id, 1)} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#CBDAD2] disabled:opacity-40">↓</button>
                            <button type="button" aria-label="Remove exercise" onClick={() => removeExercise(day.id, pe.id)} className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-red-300 text-red-800">✕</button>
                          </div>
                        </div>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <Field label="Working sets">
                            <input type="number" min={1} max={50} value={pe.workingSets} onChange={(e) => updateExercise(day.id, pe.id, { workingSets: boundedFormNumber(e.target.value, 1, 50) ?? 1 })} className={inputCls} />
                          </Field>
                          <Field label="Reps min">
                            <input type="number" min={0} max={1000} value={pe.repsMin} onChange={(e) => updateExercise(day.id, pe.id, { repsMin: boundedFormNumber(e.target.value, 0, 1000) ?? 0 })} className={inputCls} />
                          </Field>
                          <Field label="Reps max">
                            <input type="number" min={0} max={1000} value={pe.repsMax} onChange={(e) => updateExercise(day.id, pe.id, { repsMax: boundedFormNumber(e.target.value, 0, 1000) ?? 0 })} className={inputCls} />
                          </Field>
                          <Field label="Rest (sec)">
                            <input type="number" min={0} max={7200} step={15} value={pe.restSeconds} onChange={(e) => updateExercise(day.id, pe.id, { restSeconds: boundedFormNumber(e.target.value, 0, 7200) ?? 0 })} className={inputCls} />
                          </Field>
                        </div>
                        {alts.length > 0 && (
                          <Field label="Replace with a suggested alternative">
                            <select value="" onChange={(e) => { if (e.target.value) replaceExercise(day.id, pe.id, e.target.value); }} className={inputCls}>
                              <option value="">Keep current exercise</option>
                              {alts.map((a) => (
                                <option key={a!.slug} value={a!.slug}>{a!.name} ({a!.pattern})</option>
                              ))}
                            </select>
                          </Field>
                        )}
                      </div>
                    );
                  })}
                  <div>
                    <Field label="Add an exercise to this day">
                      <input type="search" maxLength={100} value={addSearch} onChange={(e) => setAddSearch(e.target.value)} placeholder="Search the library — e.g. row, squat…" className={inputCls} />
                    </Field>
                    {searchResults.length > 0 && (
                      <ul className="mt-1 space-y-1">
                        {searchResults.map((r) => (
                          <li key={r.slug}>
                            <button type="button" onClick={() => addExerciseToDay(day.id, r.slug)} className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-x-2 gap-y-0.5 rounded-lg border border-[#CBDAD2] bg-white px-3 py-2 text-left text-sm font-semibold hover:bg-[#F7FAF7]">
                              <span className="min-w-0">{r.name}</span>
                              <span className="text-[#172B29]/60">{r.primaryMuscles.join(', ')}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <h2 className="mb-2 mt-6 text-lg font-bold">3 · Review &amp; save</h2>
      <Card>
        <Field label="Changes apply from">
          <input type="date" value={effectiveFrom} min={addDaysISO(todayISO(), 1)} onChange={(e) => setEffectiveFrom(e.target.value)} className={inputCls} />
        </Field>
        <p className="mt-1 text-sm text-[#172B29]/60">
          Future days are rebuilt from this date. Sessions you already started or completed stay as they were.
        </p>
        <h3 className="mt-4 font-bold">Affected dates (next 7 days from {effectiveFrom})</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {affected.map((a) => (
            <li key={a.date} className={a.changed ? 'font-semibold' : 'text-[#172B29]/60'}>
              {a.date}: {String(a.oldLabel)} {a.changed ? `→ ${String(a.newLabel)}` : '(no change)'}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn onClick={() => setReviewOpen(true)}>Review &amp; save</Btn>
          <BtnLink href={`/plans/${plan.id}`} variant="secondary">Cancel</BtnLink>
        </div>
        {reviewOpen && (
          <div className="mt-4 rounded-xl bg-[#e6efe9] p-4">
            <p className="font-semibold">
              Publish these changes from {effectiveFrom}? {affected.filter((a) => a.changed).length} of the next 7 days change.
            </p>
            <p className="mt-1 text-sm text-[#172B29]/70">
              Your logged history is untouched. The new schedule starts on {effectiveFrom}.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn onClick={publish}>Publish changes</Btn>
              <Btn variant="secondary" onClick={() => setReviewOpen(false)}>Keep editing</Btn>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
