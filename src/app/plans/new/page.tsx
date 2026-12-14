'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useStore, planFromTemplate } from '@/lib/store';
import { Btn, Card, Field, PageTitle, inputCls } from '@/components/ui';
import { DayTypePicker } from '@/components/DayTypePicker';
import { templatesForMode } from '@/data/templates';
import type { WeekdayMap } from '@/lib/types';
import { defaultWeekdayMap, trainingDayCount } from '@/lib/types';
import { templateFits } from '@/lib/domain';
import { uid } from '@/lib/domain';

export default function NewPlanPage() {
  const { state, update } = useStore();
  const router = useRouter();
  const [name, setName] = useState('My custom plan');
  const [cloneId, setCloneId] = useState<string>('blank');
  const [weekdayMap, setWeekdayMap] = useState<WeekdayMap>(defaultWeekdayMap());
  const daysOn = trainingDayCount(weekdayMap);

  const create = () => {
    const base = cloneId === 'blank' ? null : planFromTemplate(cloneId, weekdayMap);
    const plan = base
      ? { ...base, id: uid(), name: name.trim().slice(0, 300), kind: 'template' as const }
      : {
          id: uid(),
          templateId: null,
          name: name.trim().slice(0, 300),
          kind: 'custom' as const,
          weekdayMap: { ...weekdayMap },
          sessions: [],
          createdAt: new Date().toISOString(),
          active: true,
          archivedAt: null,
          effectiveFrom: new Date().toISOString().slice(0, 10),
        };
    update((prev) => ({
      ...prev,
      plans: [...prev.plans.map((p) => ({ ...p, active: false, archivedAt: p.active ? new Date().toISOString() : p.archivedAt })), plan],
      activePlanId: plan.id,
    }));
    router.push(`/plans/${plan.id}/edit`);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Build a custom plan" sub="Start blank or clone a template, then edit days and exercises in the builder." />
      <Card className="space-y-4">
        <Field label="Plan name">
          <input maxLength={300} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
        </Field>
        <Field label="Start from">
          <select value={cloneId} onChange={(e) => setCloneId(e.target.value)} className={inputCls}>
            <option value="blank">Blank plan — add sessions yourself</option>
            {templatesForMode(state.profile.gymMode).map((t) => (
              <option key={t.id} value={t.id}>
                Clone: {t.name} {templateFits(t, daysOn) ? '' : '(does not fit your days)'}
              </option>
            ))}
          </select>
        </Field>
        <div>
          <p className="mb-2 text-sm font-semibold">Your week — {daysOn} training day{daysOn === 1 ? '' : 's'} on</p>
          <DayTypePicker value={weekdayMap} onChange={setWeekdayMap} />
        </div>
        <Btn onClick={create} disabled={!name.trim()}>
          Create plan and open the builder
        </Btn>
      </Card>
    </div>
  );
}
