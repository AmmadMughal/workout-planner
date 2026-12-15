'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useStore, planFromTemplate } from '@/lib/store';
import { Btn, BtnLink, Chip, PageTitle } from '@/components/ui';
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
  if (!template)
    return (
      <div>
        <PageTitle title="Template not found" sub="That plan template isn’t available. Your own plans are unchanged." />
        <Link href="/plans" className="font-semibold text-[#133632] underline">See all plans</Link>
      </div>
    );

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
        <Chip>About {template.durationMin} min</Chip>
        <Chip>{template.experience.join(', ')}</Chip>
      </div>
      <p className="mb-4 text-sm text-[#172B29]/70">
        Equipment: {template.equipment.join(', ')} · Template version {template.version}
      </p>
      <p className="mb-4 rounded-xl bg-[#e6efe9] p-3 text-sm">
        <strong>Example loads.</strong> Any kilogram figure below is a starting example, not a load
        chosen for you. Pick a load you can control for the rep range, stop if something hurts, and
        let your first logged session become your reference. A progression suggestion appears only
        after two sessions at the top of the range.
      </p>
      {fits ? (
        <div className="mb-4 flex flex-wrap gap-2">
          <Btn onClick={activate}>Activate this plan</Btn>
          <BtnLink href="/visuals" variant="secondary">Exercise visuals</BtnLink>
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
              { label: 'About', value: `${template.durationMin} min` },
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
        Activating copies this template into your profile on this device — the template itself never changes, and your logged history keeps its original targets.
      </p>
    </div>
  );
}
