/**
 * Static divider strip: lime words on deep green. Deliberately not animated
 * (no pause control to miss, nothing moving for reduced-motion users) and
 * deliberately not "train every day" — rest days are part of every plan here.
 * Decorative: the same information is in the headings around it.
 */
const DEFAULT_ITEMS = ['Push', 'Pull', 'Legs', 'Rest counts', 'Home or gym', 'Log every set'];

export function Marquee({ items = DEFAULT_ITEMS }: { items?: string[] }) {
  return (
    <div aria-hidden="true" className="bg-[#133632] px-4 py-3">
      <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-sm font-extrabold uppercase tracking-[0.2em] text-[#C9F477]">
        {items.map((item, i) => (
          <span key={item} className="inline-flex items-center gap-3">
            {i > 0 && <span aria-hidden="true">•</span>}
            {item}
          </span>
        ))}
      </p>
    </div>
  );
}
