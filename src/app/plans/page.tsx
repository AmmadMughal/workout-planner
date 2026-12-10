'use client';

import Link from 'next/link';
import { useStore, activePlan } from '@/lib/store';
import { Btn, Card, Chip, PageTitle } from '@/components/ui';
import { DayTabPills } from '@/components/DayTabPills';
import { templatesForMode } from '@/data/templates';
import Image from 'next/image';
import { ModeToggle } from '@/components/ModeToggle';
import { templateFitMessage, templateFits } from '@/lib/domain';
import { trainingDayCount } from '@/lib/types';

export default function PlansPage() {
  const { state, update } = useStore();
  const mode = state.profile.gymMode;
  const templates = templatesForMode(mode);
  const plan = activePlan(state);
  const daysOn = plan ? trainingDayCount(plan.weekdayMap) : trainingDayCount(state.plans[0]?.weekdayMap ?? { 1: 'training', 2: 'training', 3: 'training', 4: 'training', 5: 'rest', 6: 'training', 7: 'training' });

  return (
    <div>
      <PageTitle title="Plan" sub="Your active plan, templates and custom plans. Days are fully dynamic — change any weekday in Edit schedule." />
      <DayTabPills />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/plans/new"><Btn>Build a custom plan</Btn></Link>
        <Link href="/calendar"><Btn variant="secondary">Calendar</Btn></Link>
        <Link href="/exercises"><Btn variant="secondary">Exercise library</Btn></Link>
      </div>

      <div className="mb-4">
        <ModeToggle
          value={mode}
          onChange={(m) => update((prev) => ({ ...prev, profile: { ...prev.profile, gymMode: m } }))}
        />
      </div>

      {plan ? (
        <Card className="mb-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold">{plan.name}</h2>
              <p className="text-sm text-[#172B29]/70">
                Active since {plan.effectiveFrom} · {daysOn} training day{daysOn === 1 ? '' : 's'} on · {plan.sessions.length} sessions in rotation
              </p>
            </div>
            <Chip tone="good">Active</Chip>
          </div>
          <ul className="mt-3 space-y-1">
            {plan.sessions.map((s) => (
              <li key={s.id} className="flex justify-between gap-2 border-b border-[#CBDAD2]/60 pb-1 text-sm last:border-0">
                <span className="font-semibold">{s.label}</span>
                <span className="text-[#172B29]/60">{s.exercises.length} exercises</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/plans/${plan.id}`}><Btn>View plan</Btn></Link>
            <Link href={`/plans/${plan.id}/edit`}><Btn variant="secondary">Edit schedule &amp; sessions</Btn></Link>
          </div>
        </Card>
      ) : (
        <Card className="mb-6">
          <h2 className="text-xl font-bold">No active plan</h2>
          <p className="mt-1 text-[#172B29]/70">Pick a template below or build a custom one.</p>
        </Card>
      )}

      {state.plans.filter((p) => !p.active && p.archivedAt).length > 0 && (
        <Card className="mb-6">
          <h2 className="text-lg font-bold">Archived plans</h2>
          <ul className="mt-2 space-y-1 text-sm text-[#172B29]/70">
            {state.plans.filter((p) => p.archivedAt).map((p) => (
              <li key={p.id}>{p.name} — archived {p.archivedAt}</li>
            ))}
          </ul>
        </Card>
      )}

      <h2 className="mb-3 text-lg font-bold">Templates</h2>
      <p className="mb-3 text-sm text-[#172B29]/70">
        Fit is checked against your current days on ({daysOn} training). If a template needs more days
        than you have on, a compatible lower-frequency alternative is shown instead of silently breaking.
      </p>
      <div className="space-y-3">
        {templates.map((t) => {
          const fits = templateFits(t, daysOn);
          const msg = templateFitMessage(t, daysOn);
          const photo =
            t.id === 'ppl-6d' ? '/hero.jpg'
            : t.id === 'ppl-6d-home' ? '/home-workout.jpg'
            : t.id === 'home-full-body' ? '/home-band.jpg'
            : t.id === 'home-bodyweight' ? '/gym-stretch.jpg'
            : '/gym-dumbbells.jpg';
          return (
            <Card key={t.id} className="overflow-hidden !p-0">
              <div className="relative h-28 overflow-hidden sm:h-32">
                <Image src={photo} alt={`${t.name} — training photo`} fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" loading="lazy" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" aria-hidden="true" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                  <h3 className="text-xl font-extrabold text-white drop-shadow">{t.name}</h3>
                  {fits ? <Chip tone="good">Fits your days</Chip> : <Chip tone="warn">Needs more days</Chip>}
                </div>
              </div>
              <div className="p-4">
                <p className="text-sm text-[#172B29]/70">{t.description}</p>
                <p className="mt-1 text-sm">
                  {t.minDays === t.maxDays ? `${t.minDays} days/week` : `${t.minDays}–${t.maxDays} days/week`} · ~{t.durationMin} min · {t.experience.join(', ')} · {t.equipment.join(', ')}
                </p>
                {!fits && msg && <p className="mt-1 text-sm font-semibold text-amber-800">{msg}</p>}
                <div className="mt-3">
                  <Link href={`/plans/template/${t.id}`}><Btn variant="secondary">Preview</Btn></Link>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
