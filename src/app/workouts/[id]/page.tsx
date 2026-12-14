'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import { Btn, Card, Chip, Field, PageTitle, inputCls } from '@/components/ui';
import { RestTimer } from '@/components/RestTimer';
import { Confetti } from '@/components/Engagement';
import { TopDonts } from '@/components/DosDonts';
import {
  countWorkingSets,
  diffDaysISO,
  exposuresForExercise,
  sessionVolumeKg,
  suggestProgression,
  todayISO,
  uid,
} from '@/lib/domain';
import { getExercise, searchExercises } from '@/data/exercises';
import { gifPathFor } from '@/lib/exerciseDetail';
import { photoAltFor, photoPathFor } from '@/data/exercisePhotos';
import { MuscleBodyMap } from '@/components/MuscleBodyMap';
import Image from 'next/image';
import type { WorkoutSession, WorkoutSet } from '@/lib/types';
import { boundedFormNumber } from '@/lib/security';

// 3D viewer is client-only and lazy — Three.js never ships on other pages.
const Exercise3DViewer = dynamic(
  () => import('@/components/Exercise3DViewer').then((m) => m.Exercise3DViewer),
  {
    ssr: false,
    loading: () => <div className="skeleton h-48 rounded-2xl" aria-label="Loading 3D demo" />,
  },
);

function SetRow({
  set,
  exerciseSlug,
  editable,
  onChange,
  onDelete,
}: {
  set: WorkoutSet;
  exerciseSlug: string;
  editable: boolean;
  onChange: (patch: Partial<WorkoutSet>) => void;
  onDelete: () => void;
}) {
  const ex = getExercise(exerciseSlug);
  const isTimed = ex?.trackingMode === 'timed';
  const isLoaded = ex?.trackingMode === 'loaded' || ex?.trackingMode === 'bodyweight';
  return (
    <div className={`flex flex-wrap items-center gap-2 rounded-xl border border-[#CBDAD2] bg-white p-2 ${set.status === 'synced' ? 'animate-set-flash' : ''}`}>
      <span className="w-14 text-sm font-bold">
        Set {set.position} {set.kind === 'warmup' ? '(warm-up)' : ''}
      </span>
      {isTimed ? (
        <label className="flex items-center gap-1 text-sm">
          Seconds
          <input
            type="number" min={0} max={86400} value={set.durationS ?? ''} disabled={!editable}
            onChange={(e) => onChange({ durationS: boundedFormNumber(e.target.value, 0, 86400) ?? undefined })}
            className="w-20 rounded-lg border border-[#CBDAD2] px-2 py-1.5 tabular-nums" aria-label={`Set ${set.position} seconds`}
          />
        </label>
      ) : (
        <>
          <label className="flex items-center gap-1 text-sm">
            Reps
            <input
              type="number" min={0} max={200} value={set.reps ?? ''} disabled={!editable}
              onChange={(e) => onChange({ reps: boundedFormNumber(e.target.value, 0, 200) ?? undefined })}
              className="w-20 rounded-lg border border-[#CBDAD2] px-2 py-1.5 tabular-nums" aria-label={`Set ${set.position} reps`}
            />
          </label>
          {isLoaded && (
            <label className="flex items-center gap-1 text-sm">
              Load (kg{ex?.loadBasis === 'per-hand' ? ' per hand' : ''})
              <input
                type="number" min={0} max={2000} step={0.5} value={set.loadKg ?? ''} disabled={!editable}
                onChange={(e) => onChange({ loadKg: boundedFormNumber(e.target.value, 0, 2000) ?? undefined })}
                className="w-20 rounded-lg border border-[#CBDAD2] px-2 py-1.5 tabular-nums" aria-label={`Set ${set.position} load in kilograms`}
              />
            </label>
          )}
          {ex?.trackingMode === 'assisted' && (
            <label className="flex items-center gap-1 text-sm">
              Assistance (kg)
              <input
                type="number" min={0} max={2000} step={0.5} value={set.assistanceKg ?? ''} disabled={!editable}
                onChange={(e) => onChange({ assistanceKg: boundedFormNumber(e.target.value, 0, 2000) ?? undefined })}
                className="w-20 rounded-lg border border-[#CBDAD2] px-2 py-1.5 tabular-nums" aria-label={`Set ${set.position} assistance in kilograms`}
              />
            </label>
          )}
        </>
      )}
      <label className="flex items-center gap-1 text-sm">
        RIR
        <input
          type="number" min={0} max={10} value={set.rir ?? ''} disabled={!editable}
          onChange={(e) => onChange({ rir: boundedFormNumber(e.target.value, 0, 10) ?? undefined })}
          className="w-14 rounded-lg border border-[#CBDAD2] px-2 py-1.5 tabular-nums" aria-label={`Set ${set.position} reps in reserve`}
        />
      </label>
      <span className={`text-xs font-semibold ${set.status === 'pending' ? 'text-amber-800' : 'text-green-800'}`} role="status">
        {set.status === 'pending' ? '● Pending' : '● Synced'}
      </span>
      {editable && (
        <button type="button" onClick={onDelete} aria-label={`Delete set ${set.position}`} className="ml-auto flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-red-300 text-red-800">
          ✕
        </button>
      )}
    </div>
  );
}

export default function WorkoutPage() {
  const params = useParams();
  const sessionId = String(params.id);
  const { state, update } = useStore();
  const router = useRouter();
  const session = state.sessions.find((s) => s.id === sessionId);
  const [activeExercise, setActiveExercise] = useState<string | null>(null);
  const [addSearch, setAddSearch] = useState('');
  const [ackQueue, setAckQueue] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  // Simulate the sync queue: pending sets become synced shortly after save when online.
  useEffect(() => {
    if (!session) return;
    const pending = session.exercises.flatMap((e) => e.sets).some((s) => s.status === 'pending');
    if (!pending) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const t = setTimeout(() => {
      update((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.id === sessionId
            ? { ...s, exercises: s.exercises.map((e) => ({ ...e, sets: e.sets.map((set) => ({ ...set, status: 'synced' as const })) })) }
            : s,
        ),
      }));
    }, 900);
    return () => clearTimeout(t);
  }, [session, sessionId, update]);

  const editable = useMemo(() => {
    if (!session) return false;
    return diffDaysISO(session.localDate, todayISO()) <= 7;
  }, [session]);

  const pendingCount = session?.exercises.flatMap((e) => e.sets).filter((s) => s.status === 'pending').length ?? 0;
  const volume = session ? sessionVolumeKg(session, getExercise) : 0;
  const workingSets = session ? countWorkingSets(session) : 0;
  const [elapsedMin, setElapsedMin] = useState(0);
  const startedAt = session?.startedAt;
  useEffect(() => {
    if (!startedAt) return;
    const updateElapsed = () =>
      setElapsedMin(Math.max(1, Math.round((Date.now() - new Date(startedAt).getTime()) / 60000)));
    updateElapsed();
    const id = window.setInterval(updateElapsed, 30000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  const records = useMemo(() => {
    if (!session) return [];
    // New records: best load per exercise vs history (same variant).
    const out: string[] = [];
    for (const ex of session.exercises) {
      const best = Math.max(0, ...ex.sets.filter((s) => s.kind === 'working').map((s) => s.loadKg ?? 0));
      if (best <= 0) continue;
      const prevBest = Math.max(
        0,
        ...state.sessions
          .filter((s) => s.id !== sessionId)
          .flatMap((s) => s.exercises)
          .filter((e) => e.exerciseSlug === ex.exerciseSlug)
          .flatMap((e) => e.sets.filter((s) => s.kind === 'working').map((s) => s.loadKg ?? 0)),
      );
      if (best > prevBest) {
        const name = getExercise(ex.exerciseSlug)?.name ?? ex.exerciseSlug;
        out.push(`${name}: new best ${best} kg`);
      }
    }
    return out;
  }, [session, state.sessions, sessionId]);

  if (!session) return <p>Workout not found. <Link href="/today" className="underline">Back to Today</Link></p>;

  const patchSession = (fn: (s: WorkoutSession) => WorkoutSession) => {
    update((prev) => ({ ...prev, sessions: prev.sessions.map((s) => (s.id === sessionId ? fn(s) : s)) }));
  };

  const addSet = (exerciseId: string, kind: 'warmup' | 'working') => {
    const ex = session.exercises.find((e) => e.id === exerciseId);
    if (!ex) return;
    const position = ex.sets.length + 1;
    const prevWorking = ex.sets.filter((s) => s.kind === 'working').at(-1);
    const set: WorkoutSet = {
      id: uid(), position, kind, side: 'both',
      reps: kind === 'working' ? ex.target.repsMax : undefined,
      loadKg: ex.target.loadKg,
      durationS: ex.target.durationSeconds,
      status: 'pending', createdAt: new Date().toISOString(),
    };
    patchSession((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.id === exerciseId ? { ...e, state: 'active' as const, sets: [...e.sets, set] } : e,
      ),
    }));
    void prevWorking;
  };

  const copyPrevious = (exerciseId: string) => {
    const ex = session.exercises.find((e) => e.id === exerciseId);
    if (!ex) return;
    const last = state.sessions
      .filter((s) => s.id !== sessionId && (s.status === 'completed' || s.status === 'partial'))
      .flatMap((s) => s.exercises)
      .filter((e) => e.exerciseSlug === ex.exerciseSlug)
      .at(-1);
    const lastSet = last?.sets.filter((s) => s.kind === 'working').at(-1);
    if (!lastSet) return;
    const set: WorkoutSet = {
      id: uid(), position: ex.sets.length + 1, kind: 'working', side: 'both',
      reps: lastSet.reps, loadKg: lastSet.loadKg, assistanceKg: lastSet.assistanceKg,
      durationS: lastSet.durationS, status: 'pending', createdAt: new Date().toISOString(),
    };
    patchSession((s) => ({
      ...s,
      exercises: s.exercises.map((e) => (e.id === exerciseId ? { ...e, sets: [...e.sets, set] } : e)),
    }));
  };

  const updateSet = (exerciseId: string, setId: string, patch: Partial<WorkoutSet>) => {
    patchSession((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.id === exerciseId ? { ...e, sets: e.sets.map((set) => (set.id === setId ? { ...set, ...patch, status: 'pending' as const } : set)) } : e,
      ),
    }));
  };

  const deleteSet = (exerciseId: string, setId: string) => {
    patchSession((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.id === exerciseId ? { ...e, sets: e.sets.filter((set) => set.id !== setId).map((set, i) => ({ ...set, position: i + 1 })) } : e,
      ),
    }));
  };

  const flagDiscomfort = (exerciseId: string, flagged: boolean) => {
    const ex = session.exercises.find((e) => e.id === exerciseId);
    if (!ex) return;
    update((prev) => ({
      ...prev,
      discomfortFlags: {
        ...prev.discomfortFlags,
        [session.localDate]: { ...(prev.discomfortFlags[session.localDate] ?? {}), [ex.exerciseSlug]: flagged },
      },
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? { ...s, exercises: s.exercises.map((e) => (e.id === exerciseId ? { ...e, discomfort: flagged } : e)) }
          : s,
      ),
    }));
  };

  const substitute = (exerciseId: string, newSlug: string) => {
    const ex = getExercise(newSlug);
    if (!ex) return;
    patchSession((s) => ({
      ...s,
      exercises: s.exercises.map((e) =>
        e.id === exerciseId
          ? { ...e, exerciseSlug: newSlug, state: 'substituted' as const, substitutedForSlug: e.exerciseSlug, sets: [] }
          : e,
      ),
    }));
  };

  const addExercise = (slug: string) => {
    const ex = getExercise(slug);
    if (!ex) return;
    patchSession((s) => ({
      ...s,
      exercises: [
        ...s.exercises,
        {
          id: uid(), exerciseSlug: slug, position: s.exercises.length + 1,
          target: { id: uid(), exerciseSlug: slug, warmupSets: 1, workingSets: 3, repsMin: 8, repsMax: 12, restSeconds: 90, loadBasis: ex.loadBasis, required: false },
          state: 'queued' as const, sets: [],
        },
      ],
    }));
    setAddSearch('');
  };

  const finish = (result: 'completed' | 'partial') => {
    const hasEffort = session.exercises.some((e) => e.sets.some((s) => s.kind === 'working'));
    if (!hasEffort) return;
    patchSession((s) => ({ ...s, status: result, endedAt: new Date().toISOString(), version: s.version + 1 }));
    setShowSummary(true);
    window.scrollTo({ top: 0 });
  };

  const minWorking = (exerciseId: string) => {
    const ex = session.exercises.find((e) => e.id === exerciseId);
    if (!ex) return false;
    const working = ex.sets.filter((s) => s.kind === 'working');
    return ex.target.required && working.length >= ex.target.workingSets;
  };
  const allRequiredMet = session.exercises.filter((e) => e.target.required).every((e) => minWorking(e.id));
  const canComplete = session.exercises.some((e) => e.sets.some((s) => s.kind === 'working')) && allRequiredMet;
  const canPartial = session.exercises.some((e) => e.sets.some((s) => s.kind === 'working'));

  const finished = session.status === 'completed' || session.status === 'partial';

  const searchResults = addSearch.trim() ? searchExercises(addSearch).slice(0, 6) : [];

  return (
    <div>
      <PageTitle
        title={session.planDayLabel}
        sub={`${session.localDate} · ${session.status === 'in_progress' ? 'In progress' : session.status} · started ${new Date(session.startedAt).toLocaleTimeString()}`}
      />

      {showSummary && finished && (
        <Confetti show={session.status === 'completed'} />
      )}
      {showSummary && finished && (
        <Card className="animate-pop-in mb-4 !border-[#133632]">
          <h2 className="text-xl font-bold">{session.status === 'completed' ? 'Workout complete' : 'Finished as partial'}</h2>
          <ul className="mt-2 space-y-1 text-[#172B29]/80">
            <li>Time: about {elapsedMin} min</li>
            <li>Working sets logged: {workingSets}</li>
            <li>Loaded volume: {volume.toLocaleString()} kg (warm-ups excluded; per-hand loads counted for both hands)</li>
            <li>Exercises: {session.exercises.filter((e) => e.sets.length > 0).length} of {session.exercises.length}</li>
            {records.length > 0 && <li>New records: {records.join('; ')}</li>}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/progress"><Btn>View progress</Btn></Link>
            <Link href="/today"><Btn variant="secondary">Back to Today</Btn></Link>
          </div>
        </Card>
      )}

      <div className="mb-4">
        <RestTimer defaultSeconds={90} />
      </div>

      {pendingCount > 0 && (
        <p role="status" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          {pendingCount} set{pendingCount === 1 ? '' : 's'} pending sync. They are saved on this device and will
          show Synced shortly. Finish requires acknowledging queued changes.
        </p>
      )}
      {!editable && (
        <p className="mb-4 rounded-xl bg-[#e6efe9] p-3 text-sm">
          This session is more than 7 days old, so sets are read-only. Recent records stay editable for 7 days.
        </p>
      )}

      <div className="space-y-4">
        {session.exercises.map((sex) => {
          const ex = getExercise(sex.exerciseSlug);
          if (!ex) return null;
          const open = activeExercise === sex.id || activeExercise === null;
          const exposures = exposuresForExercise(
            state.sessions.filter((s) => s.id !== sessionId),
            sex.exerciseSlug,
            sex.target.loadBasis,
          );
          const suggestion = suggestProgression(
            ex,
            { repsMin: sex.target.repsMin, repsMax: sex.target.repsMax, workingSets: sex.target.workingSets, loadKg: sex.target.loadKg },
            exposures,
            Boolean(sex.discomfort),
          );
          const decided = state.progressionDecisions.find((d) => d.exerciseSlug === sex.exerciseSlug && d.status === 'offered');
          const prevSets = state.sessions
            .filter((s) => s.id !== sessionId)
            .flatMap((s) => s.exercises)
            .filter((e) => e.exerciseSlug === sex.exerciseSlug)
            .at(-1)?.sets.filter((s) => s.kind === 'working');
          return (
            <Card key={sex.id}>
              <button
                type="button"
                onClick={() => setActiveExercise(open && activeExercise ? null : sex.id)}
                className="flex w-full items-center gap-3 text-left"
                aria-expanded={open}
              >
                <span className="relative h-16 w-[4.5rem] shrink-0 overflow-hidden rounded-lg bg-[#e6efe9]">
                  {photoPathFor(ex.slug) ? (
                    <Image src={photoPathFor(ex.slug)!} alt={photoAltFor(ex.slug) ?? `${ex.name} photograph`} fill sizes="72px" className="object-cover" loading="lazy" />
                  ) : gifPathFor(ex.slug) ? (
                    <Image src={gifPathFor(ex.slug)!} alt={`${ex.name} — animated demo`} fill sizes="72px" className="object-cover" loading="lazy" />
                  ) : (
                    <span className="block h-full w-full p-1 [&_svg]:h-full [&_svg]:w-auto [&_figcaption]:hidden">
                      <MuscleBodyMap primaryMuscles={ex.primaryMuscles} secondaryMuscles={ex.secondaryMuscles} views="front" bare />
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-tight">{ex.name}</span>
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {ex.primaryMuscles.map((m) => (
                      <span key={m} className="rounded-full bg-[#e5484d]/10 px-2 py-0.5 text-xs font-semibold text-[#b91c1c]">{m}</span>
                    ))}
                    {ex.secondaryMuscles.slice(0, 2).map((m) => (
                      <span key={m} className="rounded-full bg-[#22c55e]/10 px-2 py-0.5 text-xs font-semibold text-[#15803d]">{m}</span>
                    ))}
                  </span>
                  <span className="mt-1 block text-sm text-[#172B29]/70">
                    <strong className="text-base tabular-nums text-[#172B29]">Target {sex.target.workingSets} × {sex.target.repsMin}–{sex.target.repsMax}</strong>
                    {sex.target.loadKg ? (
                      <span className="tabular-nums">{' · '}<strong className="text-base text-[#172B29]">{sex.target.loadKg} kg</strong>{sex.target.loadBasis === 'per-hand' ? ' per hand' : ''}</span>
                    ) : (
                      ''
                    )}
                    {sex.target.restSeconds ? ` · rest ${sex.target.restSeconds}s` : ''}
                    {sex.state === 'substituted' ? ' · substituted' : ''}
                    {sex.sets.length > 0 ? ` · ${sex.sets.length} set${sex.sets.length === 1 ? '' : 's'} logged` : ''}
                  </span>
                </span>
                <span aria-hidden="true" className="shrink-0 text-xl">{open ? '▾' : '▸'}</span>
              </button>

              {open && (
                <div className="mt-3 space-y-3 border-t border-[#CBDAD2] pt-3">
                  <details>
                    <summary className="cursor-pointer text-sm font-semibold text-[#133632]">View technique</summary>
                    <div className="mt-2">
                      {photoPathFor(ex.slug) && (
                        <div className="relative mb-2 aspect-[16/10] overflow-hidden rounded-xl">
                          <Image src={photoPathFor(ex.slug)!} alt={photoAltFor(ex.slug) ?? `${ex.name} photograph`} fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" loading="lazy" />
                        </div>
                      )}
                      <Exercise3DViewer
                        slug={ex.slug}
                        pattern={ex.pattern}
                        name={ex.name}
                        startDescription={ex.startDescription}
                        endDescription={ex.endDescription}
                        compact
                        showControls={false}
                      />
                      <ul className="mt-2 list-disc pl-5 text-sm text-[#172B29]/80">
                        {ex.cues.map((c) => <li key={c}>{c}</li>)}
                      </ul>
                      <div className="mt-2">
                        <TopDonts donts={ex.donts} limit={2} />
                      </div>
                      <p className="mt-2 text-sm">
                        <Link href={`/exercises/${ex.slug}`} className="font-semibold text-[#133632] underline">Open the full technique page — GIF, 3D demo and muscle diagram</Link>
                      </p>
                    </div>
                  </details>

                  {prevSets && prevSets.length > 0 && (
                    <p className="text-sm text-[#172B29]/70">
                      Previous: {prevSets.map((s) => `${s.reps} reps${s.loadKg ? ` @ ${s.loadKg} kg` : ''}`).join(' · ')}
                    </p>
                  )}

                  {suggestion.offer && !decided && (
                    <div className="rounded-xl bg-[#C9F477]/50 p-3">
                      <p className="text-sm font-bold">Progression suggestion</p>
                      <p className="text-sm">{suggestion.reason}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Btn
                          onClick={() => {
                            update((prev) => ({
                              ...prev,
                              progressionDecisions: [
                                ...prev.progressionDecisions,
                                { id: uid(), exerciseSlug: sex.exerciseSlug, ruleVersion: 'v1', priorValue: String(sex.target.loadKg ?? ''), proposedValue: suggestion.proposedNote ?? String(suggestion.proposedLoadKg ?? ''), status: 'accepted', decidedAt: new Date().toISOString(), reason: suggestion.reason },
                              ],
                              sessions: prev.sessions.map((s) =>
                                s.id === sessionId
                                  ? { ...s, exercises: s.exercises.map((e) => (e.id === sex.id && suggestion.proposedLoadKg ? { ...e, target: { ...e.target, loadKg: suggestion.proposedLoadKg } } : e)) }
                                  : s,
                              ),
                            }));
                          }}
                        >
                          {suggestion.proposedLoadKg ? `Accept ${suggestion.proposedLoadKg} kg` : 'Accept'}
                        </Btn>
                        <Btn variant="secondary" onClick={() => update((prev) => ({ ...prev, progressionDecisions: [...prev.progressionDecisions, { id: uid(), exerciseSlug: sex.exerciseSlug, ruleVersion: 'v1', priorValue: String(sex.target.loadKg ?? ''), proposedValue: suggestion.proposedNote ?? String(suggestion.proposedLoadKg ?? ''), status: 'kept', decidedAt: new Date().toISOString(), reason: suggestion.reason }] }))}>
                          Keep current
                        </Btn>
                        <Btn variant="secondary" onClick={() => update((prev) => ({ ...prev, progressionDecisions: [...prev.progressionDecisions, { id: uid(), exerciseSlug: sex.exerciseSlug, ruleVersion: 'v1', priorValue: String(sex.target.loadKg ?? ''), proposedValue: suggestion.proposedNote ?? String(suggestion.proposedLoadKg ?? ''), status: 'dismissed', decidedAt: new Date().toISOString(), reason: suggestion.reason }] }))}>
                          Dismiss
                        </Btn>
                      </div>
                    </div>
                  )}
                  {!suggestion.offer && exposures.length >= 1 && (
                    <p className="text-sm text-[#172B29]/60">{suggestion.reason}</p>
                  )}

                  <div className="space-y-2">
                    {sex.sets.map((set) => (
                      <SetRow
                        key={set.id}
                        set={set}
                        exerciseSlug={sex.exerciseSlug}
                        editable={editable && !finished}
                        onChange={(patch) => updateSet(sex.id, set.id, patch)}
                        onDelete={() => deleteSet(sex.id, set.id)}
                      />
                    ))}
                  </div>

                  {!finished && editable && (
                    <div className="flex flex-wrap gap-2">
                      <Btn variant="secondary" onClick={() => addSet(sex.id, 'working')}>Log set</Btn>
                      <Btn variant="secondary" onClick={() => addSet(sex.id, 'warmup')}>Add warm-up set</Btn>
                      <Btn variant="secondary" onClick={() => copyPrevious(sex.id)}>Copy previous values</Btn>
                      <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#CBDAD2] px-3 text-sm font-semibold">
                        <input type="checkbox" checked={Boolean(sex.discomfort)} onChange={(e) => flagDiscomfort(sex.id, e.target.checked)} className="h-5 w-5 accent-red-800" />
                        Discomfort / technique issue
                      </label>
                    </div>
                  )}
                  {sex.discomfort && (
                    <p className="text-sm font-semibold text-red-800">
                      Discomfort flagged — load increases are suppressed for this exercise. Consider repeating the current load or a reviewed alternative.
                    </p>
                  )}
                  {!finished && ex.alternatives.length > 0 && (
                    <Field label="Substitute this exercise">
                      <select value="" onChange={(e) => { if (e.target.value) substitute(sex.id, e.target.value); }} className={inputCls}>
                        <option value="">Keep {ex.name}</option>
                        {ex.alternatives.map((slug) => {
                          const a = getExercise(slug);
                          return a ? <option key={slug} value={slug}>{a.name} ({a.pattern})</option> : null;
                        })}
                      </select>
                    </Field>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {!finished && (
        <Card className="mt-4">
          <h2 className="text-lg font-bold">Add an exercise</h2>
          <Field label="Search the library">
            <input type="search" maxLength={100} value={addSearch} onChange={(e) => setAddSearch(e.target.value)} placeholder="e.g. row, plank, curl…" className={inputCls} />
          </Field>
          {searchResults.length > 0 && (
            <ul className="mt-1 space-y-1">
              {searchResults.map((r) => (
                <li key={r.slug}>
                  <button type="button" onClick={() => addExercise(r.slug)} className="flex min-h-[44px] w-full items-center justify-between rounded-lg border border-[#CBDAD2] bg-white px-3 text-left text-sm font-semibold hover:bg-[#F7FAF7]">
                    <span>{r.name}</span>
                    <span className="text-[#172B29]/60">{r.primaryMuscles.join(', ')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {!finished && (
        <Card className="mt-4">
          <h2 className="text-lg font-bold">Finish workout</h2>
          <p className="mt-1 text-sm text-[#172B29]/70">
            Complete needs at least one working set and the working-set minimums for required exercises
            {allRequiredMet ? ' — all met.' : ' — not all met yet.'}
            {' '}Partial keeps everything you logged and labels the session clearly.
          </p>
          {pendingCount > 0 && (
            <label className="mt-3 flex min-h-[44px] items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
              <input type="checkbox" checked={ackQueue} onChange={(e) => setAckQueue(e.target.checked)} className="mt-1 h-5 w-5 accent-[#133632]" />
              <span className="text-sm font-semibold">I understand {pendingCount} set{pendingCount === 1 ? ' is' : 's are'} still pending sync and will finish anyway.</span>
            </label>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn disabled={!canComplete || (pendingCount > 0 && !ackQueue)} onClick={() => finish('completed')}>
              Finish — complete
            </Btn>
            <Btn variant="secondary" disabled={!canPartial || (pendingCount > 0 && !ackQueue)} onClick={() => finish('partial')}>
              Finish as partial
            </Btn>
            <Btn variant="ghost" onClick={() => router.push('/today')}>Exit (resume later)</Btn>
          </div>
          <p className="mt-2 text-sm text-[#172B29]/60">
            Working sets: {workingSets} · Volume so far: {volume.toLocaleString()} kg · Elapsed: ~{elapsedMin} min
          </p>
        </Card>
      )}

      {finished && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/today"><Btn>Back to Today</Btn></Link>
          <Link href="/progress/history"><Btn variant="secondary">Workout history</Btn></Link>
        </div>
      )}
    </div>
  );
}
