import { PageTitle, Card } from '@/components/ui';

export const metadata = { title: 'Terms', description: 'What Workout Planner is and is not: general wellness content, no account, no notifications, no promised results.' };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Terms" sub="Last updated 15 December 2026" />
      <Card className="space-y-4 text-[#172B29]/85">
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Who can use it</h2>
          <p>Workout Planner is intended for adults aged 18 and over. Setup asks you to confirm this; the sample data and exercise library can be looked at without setting up a profile.</p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">What the app is</h2>
          <p>
            A planning and logging tool for training and meals, with no app server, cloud account,
            notifications or coach. Exercise instructions, templates, example starting loads and
            recipes are general wellness content. They are not a substitute for professional
            coaching, medical advice or a dietitian&apos;s guidance, and no result is promised.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Your responsibility</h2>
          <p>
            Train within your ability, choose loads you can control, and stop if something hurts.
            Seek medical advice promptly for pain that does not settle, dizziness, faintness or chest
            pain. Recipe allergens are listed from the ingredients shown and nutrition is estimated,
            so check ingredients and packaging yourself, even when a recipe is labelled.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Your data</h2>
          <p>
            Your data lives only in this browser and is not backed up. You can export it or delete it from
            Settings → Privacy. Deleting data on this device does not delete copies you exported
            yourself.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Availability</h2>
          <p>
            Features may change, and the app needs a connection to load its pages even though your
            data is stored locally. Reminders, notifications and multi-device sync are not part of
            the app, so nothing here promises them.
          </p>
        </section>
      </Card>
    </div>
  );
}
