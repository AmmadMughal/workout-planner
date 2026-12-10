'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useStore, planFromTemplate } from '@/lib/store';
import { Btn, Chip, PageTitle } from '@/components/ui';
import { getTemplate } from '@/data/templates';
import { getExercise } from '@/data/exercises';
import { SessionCard, sessionImage } from '@/components/SessionCard';
import { ExerciseRow } from '@/components/ExerciseRow';
import { sessionsForDayCount, templateFitMessage, templateFits } from '@/lib/domain';
import { trainingDayCount } from '@/lib/types';
import { PplHeroStats, TrainingRules, FuelItRight } from '@/components/PplGuide';

export default function TemplatePreviewPage() {
  const params = useParams();
  const id = String(params.id);
  const template = getTemplate(id);
  const { state, update } = useStore();
  const router = useRouter();
  const active = state.plans.find((p) => p.active);
  const daysOn = active ? trainingDayCount(active.weekdayMap) : 6;
  if (!template) return <p>Template not found.</p>;

  const fits = templateFits(template, daysOn);
  const msg = templateFitMessage(template, daysOn);
  const sessions = sessionsForDayCount(template, daysOn);

  const activate = () => {
    const weekdayMap = active?.weekdayMap ?? { 1: 'training', 2: 'training', 3: 'training', 4: 'training', 5: 'rest', 6: 'training', 7: 'training' };
    const plan = planFromTemplate(template.id, weekdayMap);
    if (!plan) return;
    update((prev) => ({
      ...prev,
      plans: [...prev.plans.map((p) => ({ ...p, active: false, archivedAt: p.active ? new Date().toISOString() : p.archivedAt })), plan],
      activePlanId: plan.id,
      onboarding: { ...prev.onboarding, chosenTemplateId: template.id, completed: true },
    }));
    router.push('/today');
  };

  return (
    <div>
      <PageTitle title={template.name} sub={template.description} />
      {template.id === 'ppl-6d' && <PplHeroStats />}
      <div className="mb-4 flex flex-wrap gap-2">
        {fits ? <Chip tone="good">Fits your {daysOn} training days</Chip> : <Chip tone="warn">{msg}</Chip>}
        <Chip>{template.minDays === template.maxDays ? `${template.minDays} days/week` : `${template.minDays}–${template.maxDays} days/week`}</Chip>
        <Chip>~{template.durationMin} min</Chip>
        <Chip>{template.experience.join(', ')}</Chip>
      </div>
      <p className="mb-4 text-sm text-[#172B29]/70">
        Equipment: {template.equipment.join(', ')} · Version {template.version} · {template.reviewer}
      </p>
      {fits ? (
        <div className="mb-4 flex flex-wrap gap-2">
          <Btn onClick={activate}>Activate this plan</Btn>
          <Link href="/visuals"><Btn variant="secondary">All Visuals — 3D gallery</Btn></Link>
        </div>
      ) : (
        <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
          {msg} Change your days in <Link href="/onboarding" className="underline">onboarding</Link> or in the
          plan editor, or pick a template that fits {daysOn} days.
        </p>
      )}
      <div className="space-y-3">
        {sessions.map((day) => (
          <SessionCard
            key={day.id}
            title={day.label}
            image={sessionImage(day.label)}
            imageAlt={`${day.label} — training photo`}
            status={null}
            stats={[
              { label: 'Exercises', value: String(day.exercises.length) },
              { label: 'Working sets', value: String(day.exercises.reduce((n, pe) => n + pe.workingSets, 0)) },
              { label: 'Approx', value: `${Math.round(day.exercises.length * 9)} min` },
            ]}
            primaries={[...new Set(day.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.primaryMuscles ?? []))]}
            secondaries={[...new Set(day.exercises.flatMap((pe) => getExercise(pe.exerciseSlug)?.secondaryMuscles ?? []))]}
          >
            <ul className="space-y-2">
              {day.exercises.map((pe) => (
                <ExerciseRow key={pe.id} slug={pe.exerciseSlug} target={pe} note={pe.note} />
              ))}
            </ul>
          </SessionCard>
        ))}
      </div>
      {template.id === 'ppl-6d' && (
        <>
          <TrainingRules />
          <FuelItRight />
        </>
      )}
      <p className="mt-4 text-sm text-[#172B29]/60">
        Activating creates a private copy — the template itself never changes, and your logged history keeps its original targets.
      </p>
    </div>
  );
}
