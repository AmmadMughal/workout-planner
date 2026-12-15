'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useStore, activePlan } from '@/lib/store';
import { Btn, BtnLink, Card, PageTitle } from '@/components/ui';
import { getExercise } from '@/data/exercises';
import { SessionCard, sessionImage } from '@/components/SessionCard';
import { ExerciseRow } from '@/components/ExerciseRow';
import { WEEKDAYS } from '@/lib/types';
import { formatDateLong } from '@/lib/domain';
import { getTemplate } from '@/data/templates';

export default function PlanDetailPage() {
  const params = useParams();
  const planId = String(params.id);
  const { state } = useStore();
  const plan = state.plans.find((p) => p.id === planId) ?? activePlan(state);
  if (!plan)
    return (
      <div>
        <PageTitle title="No plan yet" sub="Choose a template or build your own — your history and meals are unchanged." />
        <Link href="/plans" className="font-semibold text-[#133632] underline">See plans</Link>
      </div>
    );
  const durationMin = plan.templateId ? getTemplate(plan.templateId)?.durationMin : undefined;

  return (
    <div>
      <PageTitle title={plan.name} sub={`${plan.kind === 'template' ? 'From template' : 'Custom plan'} · since ${formatDateLong(plan.effectiveFrom)}${plan.archivedAt ? ' · archived' : ''}`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <BtnLink href={`/plans/${plan.id}/edit`}>Edit schedule &amp; sessions</BtnLink>
        <BtnLink href="/calendar" variant="secondary">Calendar</BtnLink>
        <BtnLink href="/today" variant="secondary">Today</BtnLink>
      </div>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Your week</h2>
        <div className="mt-2 grid grid-cols-4 gap-1.5 text-center text-sm sm:grid-cols-7 sm:gap-1">
          {WEEKDAYS.map((d) => {
            const t = plan.weekdayMap[d.iso];
            return (
              <div key={d.iso} className={`min-w-0 rounded-lg border p-1.5 sm:p-2 ${t === 'training' ? 'border-[#133632] bg-[#C9F477]/40' : 'border-[#CBDAD2] bg-white'}`}>
                <p className="font-semibold">{d.short}</p>
                <p className="text-[11px] leading-tight capitalize sm:text-xs">{t === 'training' ? 'Training' : t === 'rest' ? 'Rest' : t === 'recovery' ? 'Recovery' : 'Off'}</p>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-sm text-[#172B29]/60">Sessions spread across your training days in order. Loads are in kilograms; a template load you have not logged yet is only an example.</p>
      </Card>

      <div className="space-y-3">
        {plan.sessions.map((day) => (
          <SessionCard
            key={day.id}
            title={day.label}
            image={sessionImage(day.label)}
            imageAlt={`${day.label} — training photo`}
            status={null}
            stats={[
              { label: 'Exercises', value: String(day.exercises.length) },
              { label: 'Working sets', value: String(day.exercises.reduce((n, pe) => n + pe.workingSets, 0)) },
              durationMin
                ? { label: 'About', value: `${durationMin} min` }
                : { label: 'Warm-up sets', value: String(day.exercises.reduce((n, pe) => n + pe.warmupSets, 0)) },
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
    </div>
  );
}
