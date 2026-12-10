'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useStore, planFromTemplate } from '@/lib/store';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';
import { getTemplate } from '@/data/templates';
import { getExercise } from '@/data/exercises';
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
          <Card key={day.id}>
            <h2 className="text-lg font-bold">{day.label}</h2>
            <ul className="mt-2 space-y-2">
              {day.exercises.map((pe) => {
                const ex = getExercise(pe.exerciseSlug);
                return (
                  <li key={pe.id} className="border-b border-[#CBDAD2]/60 pb-2 text-sm last:border-0">
                    <span className="flex items-center justify-between gap-2">
                      <Link href={`/exercises/${pe.exerciseSlug}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">
                        {ex?.name ?? pe.exerciseSlug}
                      </Link>
                      <span className="tabular-nums text-[#172B29]/70">
                        {pe.workingSets} × {pe.repsMin}–{pe.repsMax}
                        {pe.durationSeconds ? ` (${pe.durationSeconds}s hold)` : ''}
                        {pe.loadKg ? ` · ${pe.loadKg} kg${pe.loadBasis === 'per-hand' ? ' per hand' : ''}` : ''} · rest {pe.restSeconds}s
                      </span>
                    </span>
                    {pe.note && <p className="mt-1 text-sm italic text-[#172B29]/70">Tip: {pe.note}</p>}
                  </li>
                );
              })}
            </ul>
          </Card>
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
