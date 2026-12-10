/**
 * Do's and Don'ts panels for an exercise.
 * Do panel: dark green text (#14532d) on light green (#dcfce7) — WCAG AA.
 * Don't panel: dark red text (#7f1d1d) on light red (#fee2e2) — WCAG AA.
 * No emojis; check / cross marks are text glyphs with aria-hidden.
 */

export function DosDonts({ dos, donts }: { dos: string[]; donts: string[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <section
        aria-labelledby="dos-heading"
        className="rounded-2xl border border-green-300 bg-[#dcfce7] p-4"
      >
        <h3 id="dos-heading" className="flex items-center gap-2 text-base font-bold text-[#14532d]">
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#14532d] text-sm font-bold text-white"
          >
            ✓
          </span>
          Do
        </h3>
        <ul className="mt-2 space-y-2 text-sm font-medium text-[#14532d]">
          {dos.map((d) => (
            <li key={d} className="flex gap-2">
              <span aria-hidden="true" className="shrink-0 font-bold">✓</span>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </section>
      <section
        aria-labelledby="donts-heading"
        className="rounded-2xl border border-red-300 bg-[#fee2e2] p-4"
      >
        <h3 id="donts-heading" className="flex items-center gap-2 text-base font-bold text-[#7f1d1d]">
          <span
            aria-hidden="true"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7f1d1d] text-sm font-bold text-white"
          >
            ✕
          </span>
          Don&rsquo;t
        </h3>
        <ul className="mt-2 space-y-2 text-sm font-medium text-[#7f1d1d]">
          {donts.map((d) => (
            <li key={d} className="flex gap-2">
              <span aria-hidden="true" className="shrink-0 font-bold">✕</span>
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Compact inline list of the top don'ts — for the workout logger technique sheet. */
export function TopDonts({ donts, limit = 2 }: { donts: string[]; limit?: number }) {
  const shown = donts.slice(0, limit);
  if (shown.length === 0) return null;
  return (
    <div className="rounded-xl border border-red-300 bg-[#fee2e2] p-3">
      <p className="text-sm font-bold text-[#7f1d1d]">Watch out — don&rsquo;t:</p>
      <ul className="mt-1 space-y-1 text-sm font-medium text-[#7f1d1d]">
        {shown.map((d) => (
          <li key={d} className="flex gap-2">
            <span aria-hidden="true" className="shrink-0 font-bold">✕</span>
            <span>{d}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
