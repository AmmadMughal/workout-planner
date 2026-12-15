import Link from 'next/link';
import { PageTitle, Card } from '@/components/ui';

export const metadata = { title: 'Privacy', description: 'What Workout Planner stores in your browser, its limits, and how to export or delete it.' };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Privacy" sub="Last updated 15 December 2026" />
      <Card className="space-y-4 text-[#172B29]/85">
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">What we store</h2>
          <p>
            Everything you enter — training plans, workout logs, meals, weight entries and settings —
            is stored only in this browser&apos;s local storage, separated by profile. The app does not
            send your plans, logs or settings anywhere, and there is no cloud account. The hosting
            provider that serves these pages may still keep standard server logs, such as the time of
            a request, the page requested, your IP address and your browser type; this app does not add
            your plans or logs to them.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">The limits of local-only storage</h2>
          <p>
            Local storage is not encrypted and the email on the profile screen is not a password or
            a verified identity — it only selects a profile in this browser. Anyone who can use
            this device or this browser profile, and any software running as you, may be able to
            open, read, change or delete the data. It also is not backed up: clearing site data,
            switching browsers or losing the device loses it unless you exported a copy. Use your
            device lock and a separate browser profile on a shared computer.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">What we do not collect</h2>
          <p>
            The app has no analytics, tracking, advertising or sharing features, and no public
            streaks or progress. What leaves the device is only what you export or show someone
            yourself, plus the ordinary web requests that fetch these pages.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Your controls</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Export all your data as JSON and CSV from Settings → Privacy.</li>
            <li>Delete all your data from Settings → Privacy. Deletion removes that profile&apos;s state, drafts and timer from this browser; exported files and other profiles remain.</li>
            <li>Hide calories and macros any time from Settings.</li>
            <li>Continue without a plan, and add one later. That choice does not hide suggestions elsewhere in the app.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Health information</h2>
          <p>
            Exercise and meal content is general wellness information, not medical advice. BMI is a
            screening measure with limited information about body composition. If you are unsure
            about exercising, seek guidance from a qualified professional first.
          </p>
        </section>
        <p>
          <Link href="/settings/privacy" className="font-semibold text-[#133632] underline">
            Open your privacy settings
          </Link>
        </p>
      </Card>
    </div>
  );
}
