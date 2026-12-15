'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore, createFreshState } from '@/lib/store';
import { safeExportFilename, sanitizeAppState, toCSV } from '@/lib/security';
import { Btn, Card, PageTitle } from '@/components/ui';

function download(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function PrivacySettingsPage() {
  const { state, deleteAllData, signOut } = useStore();
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const exportJSON = () => {
    // Export the allowlisted state only, never stray in-memory keys.
    const clean = sanitizeAppState(state, state.accountId, createFreshState(state.accountId, null));
    if (clean) download(safeExportFilename('json'), JSON.stringify(clean, null, 2), 'application/json');
  };

  const exportCSV = () => {
    const sets = state.sessions.flatMap((s) =>
      s.exercises.flatMap((e) =>
        e.sets.map((set) => ({
          date: s.localDate, session: s.planDayLabel, status: s.status, exercise: e.exerciseSlug,
          set: set.position, kind: set.kind, reps: set.reps ?? '', load_kg: set.loadKg ?? '',
          assistance_kg: set.assistanceKg ?? '', duration_s: set.durationS ?? '', rir: set.rir ?? '',
          local_status: set.status,
        })),
      ),
    );
    const meals = state.foodLog.map((e) => ({
      date: e.date, slot: e.slot, item: e.label, servings: e.servings,
      kcal: e.nutrition.kcal ?? '', protein_g: e.nutrition.proteinG ?? '',
      carb_g: e.nutrition.carbG ?? '', fat_g: e.nutrition.fatG ?? '',
    }));
    const weights = state.weightLog.map((w) => ({ date: w.date, weight_kg: w.kg }));
    download(
      safeExportFilename('csv'),
      ['# Workout sets', toCSV(sets), '', '# Food log', toCSV(meals), '', '# Weight log', toCSV(weights)].join('\n'),
      'text/csv',
    );
  };

  const doDelete = () => {
    deleteAllData();
    setDeleted(true);
    setConfirmDelete(false);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Privacy — export &amp; delete" sub="Your data lives only in this browser. Export it or delete it any time." />

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Export your data</h2>
        <p className="mt-1 text-sm text-[#172B29]/70">
          JSON includes everything (plans, sessions, meals, measurements, settings and the email
          you used for this local profile), so treat the file as private. CSV includes sets, food
          log and weight log. Exports are generated on this device — nothing is uploaded, and the
          filename contains no profile identifier.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn onClick={exportJSON}>Download JSON</Btn>
          <Btn variant="secondary" onClick={exportCSV}>Download CSV</Btn>
        </div>
      </Card>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">What is stored</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#172B29]/80">
          <li>{state.sessions.length} workout sessions, {state.sessions.reduce((n, s) => n + s.exercises.reduce((m, e) => m + e.sets.length, 0), 0)} sets</li>
          <li>{state.foodLog.length} food log entries, {Object.keys(state.mealPlan).length} days of meal plans</li>
          <li>{state.weightLog.length} weigh-ins, {state.plans.length} plans</li>
          <li>{state.accountId === 'demo' ? 'The sample data profile' : 'Your profile on this device'}, stored unencrypted in this browser</li>
        </ul>
      </Card>

      <Card className="!border-red-300">
        <h2 className="text-lg font-bold text-red-900">Delete all my data</h2>
        <p className="mt-1 text-sm text-[#172B29]/70">
          This removes this profile&apos;s stored state, plan drafts and rest timer from this
          browser — plans, sessions, meals, measurements and settings. Other local profiles and
          copies you exported yourself are not affected, and the sample data is created again
          if you return to it. This cannot be undone.
        </p>
        {!confirmDelete ? (
          <Btn variant="danger" className="mt-3" onClick={() => setConfirmDelete(true)}>Delete all my data…</Btn>
        ) : (
          <div className="mt-3 rounded-xl bg-red-50 p-4">
            <p className="font-semibold text-red-900">Are you sure? This permanently deletes all data for this profile in this browser.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Btn variant="danger" onClick={doDelete}>Yes, delete everything</Btn>
              <Btn variant="secondary" onClick={() => setConfirmDelete(false)}>Cancel</Btn>
            </div>
          </div>
        )}
        {deleted && (
          <p role="status" className="mt-3 rounded-xl bg-[#C9F477]/60 p-3 text-sm font-semibold">
            All data deleted. You can start fresh, open another profile, or return to the sample data.
          </p>
        )}
      </Card>

      <div className="mt-4 flex flex-wrap gap-2">
        <Btn
          variant="secondary"
          onClick={() => {
            signOut();
            router.push('/demo');
          }}
        >
          Switch to the sample data
        </Btn>
      </div>
    </div>
  );
}
