import { PageTitle, Card } from '@/components/ui';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Terms" sub="Last updated 10 December 2026 · Workout Planner v1" />
      <Card className="space-y-4 text-[#172B29]/85">
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Who can use it</h2>
          <p>Workout Planner is for adults aged 18 and over. Account setup asks you to confirm this.</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">What the app is</h2>
          <p>
            A planning and logging tool for training and meals. Exercise instructions and recipes are
            general wellness content reviewed for this release. They are not a substitute for
            professional coaching, medical advice or a dietitian&apos;s guidance.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Your responsibility</h2>
          <p>
            Train within your ability, stop if something hurts, and flag discomfort in the app when
            it appears — the app will stop suggesting load increases for that exercise. You are
            responsible for checking ingredients and packaging for allergens, even when a recipe is
            labelled.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Your data</h2>
          <p>
            In v1 your data lives only on your device. You can export it or delete it from
            Settings → Privacy. Deleting data on this device does not delete copies you exported
            yourself.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Availability</h2>
          <p>
            This is a v1 public release. Features may change as the planned backend (Supabase) is
            added. Planned features such as reminders, multi-device sync and paid tiers are not part
            of these terms yet.
          </p>
        </section>
      </Card>
    </div>
  );
}
