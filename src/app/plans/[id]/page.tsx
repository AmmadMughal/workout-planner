'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useStore, activePlan } from '@/lib/store';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';
import { getExercise } from '@/data/exercises';
import { WEEKDAYS } from '@/lib/types';

export default function PlanDetailPage() {
  const params = useParams();
  const planId = String(params.id);
  const { state } = useStore();
  const plan = state.plans.find((p) => p.id === planId) ?? activePlan(state);
  if (!plan) return <p>Plan not found.</p>;

  return (
    <div>
      <PageTitle title={plan.name} sub={`${plan.kind === 'template' ? 'From template' : 'Custom plan'} · active since ${plan.effectiveFrom}`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={`/plans/${plan.id}/edit`}><Btn>Edit schedule &amp; sessions</Btn></Link>
        <Link href="/calendar"><Btn variant="secondary">Calendar</Btn></Link>
        <Link href="/today"><Btn variant="secondary">Today</Btn></Link>
      </div>

      <Card className="mb-4">
        <h2 className="text-lg font-bold">Your week</h2>
        <div className="mt-2 grid grid-cols-7 gap-1 text-center text-sm">
          {WEEKDAYS.map((d) => {
            const t = plan.weekdayMap[d.iso];
            return (
              <div key={d.iso} className={`rounded-lg border p-2 ${t === 'training' ? 'border-[#133632] bg-[#C9F477]/40' : 'border-[#CBDAD2] bg-white'}`}>
                <p className="font-semibold">{d.short}</p>
                <p className="text-xs capitalize">{t === 'training' ? 'Training' : t === 'rest' ? 'Rest' : t === 'recovery' ? 'Recovery' : 'Off'}</p>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-sm text-[#172B29]/60">Sessions spread across your training days in order.</p>
      </Card>

      <div className="space-y-3">
        {plan.sessions.map((day) => (
          <Card key={day.id}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">{day.label}</h2>
              <Chip>{day.exercises.length} exercises</Chip>
            </div>
            <ul className="mt-2 space-y-2">
              {day.exercises.map((pe) => {
                const ex = getExercise(pe.exerciseSlug);
                return (
                  <li key={pe.id} className="flex items-center justify-between gap-2 border-b border-[#CBDAD2]/60 pb-2 text-sm last:border-0">
                    <Link href={`/exercises/${pe.exerciseSlug}`} className="font-semibold text-[#133632] underline-offset-2 hover:underline">
                      {ex?.name ?? pe.exerciseSlug}
                    </Link>
                    <span className="tabular-nums text-[#172B29]/70">
                      {pe.warmupSets > 0 ? `${pe.warmupSets} warm-up + ` : ''}{pe.workingSets} × {pe.repsMin}–{pe.repsMax}
                      {pe.loadKg ? ` · ${pe.loadKg} kg${pe.loadBasis === 'per-hand' ? ' per hand' : ''}` : ''} · rest {pe.restSeconds}s
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
