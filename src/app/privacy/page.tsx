import Link from 'next/link';
import { PageTitle, Card } from '@/components/ui';

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="Privacy" sub="Last updated 10 December 2026 · Workout Planner v1" />
      <Card className="space-y-4 text-[#172B29]/85">
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">What we store</h2>
          <p>
            In this release (v1), everything you enter — training plans, workout logs, meals, weight
            entries and settings — is stored only in your browser&apos;s localStorage, under a key
            scoped to your local profile. Nothing is sent to a server, because there is no server
            and no cloud account yet.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">The limits of local-only storage</h2>
          <p>
            Local storage is not encrypted and the email on the sign-in screen is not a password or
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
            No analytics, no tracking, no advertising identifiers. Weight, BMI, diet preferences,
            notes and exact intake are never shared with anyone. There is no public sharing of
            streaks or progress.
          </p>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Your controls</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Export all your data as JSON and CSV from Settings → Privacy.</li>
            <li>Delete all your data from Settings → Privacy. Deletion removes that profile&apos;s state, drafts and timer from this browser; exported files and other profiles remain.</li>
            <li>Hide calories and macros any time from Settings.</li>
            <li>Browse-only mode suppresses training and progression suggestions while keeping your history.</li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-bold text-[#172B29]">Planned backend</h2>
          <p>
            The specification plans a Supabase backend (PostgreSQL + Auth) with row-level security
            for multi-device sync. It is not wired in v1. When it arrives, sign-in, sync and
            deletion will be re-documented here before they go live.
          </p>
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
