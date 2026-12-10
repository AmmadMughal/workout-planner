'use client';

/**
 * Scrolling marquee strip (Phive-style divider): a repeating line of short
 * training words scrolling left, lime on deep green. The text is decorative
 * (aria-hidden); a static text equivalent is provided for screen readers.
 * Animation is disabled under prefers-reduced-motion (see globals.css).
 */
const DEFAULT_ITEMS = ['Train every day', 'Push', 'Pull', 'Legs', 'Home or gym', 'Stronger every week'];

export function Marquee({ items = DEFAULT_ITEMS }: { items?: string[] }) {
  const line = items.join('  •  ') + '  •  ';
  return (
    <div aria-hidden="true" className="overflow-hidden bg-[#133632] py-3">
      <p className="marquee-track whitespace-nowrap text-sm font-extrabold uppercase tracking-[0.2em] text-[#C9F477]">
        <span>{line.repeat(4)}</span>
        <span>{line.repeat(4)}</span>
      </p>
      <span className="sr-only">Train every day: push, pull, legs, home or gym, stronger every week.</span>
    </div>
  );
}
