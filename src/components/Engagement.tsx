'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

/** Count-up number that animates from 0 to `value` on mount. Static when reduced motion is on. */
export function AnimatedCounter({
  value,
  suffix = '',
  durationMs = 900,
  className = '',
}: {
  value: number;
  suffix?: string;
  durationMs?: number;
  className?: string;
}) {
  const [shown, setShown] = useState(0);
  const reduceRef = useRef(false);
  useEffect(() => {
    reduceRef.current =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceRef.current) {
      setShown(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, durationMs]);
  return (
    <span className={`tabular-nums ${className}`}>
      {shown.toLocaleString()}
      {suffix}
    </span>
  );
}

/** Animated SVG progress ring (0–1). The stroke animates in on mount. */
export function ProgressRing({
  value,
  size = 96,
  label,
  sub,
}: {
  value: number; // 0..1
  size?: number;
  label: string;
  sub?: string;
}) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setV(Math.max(0, Math.min(1, value))));
    return () => cancelAnimationFrame(id);
  }, [value]);
  const r = 40;
  const c = 2 * Math.PI * r;
  const pct = Math.round(v * 100);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        role="img"
        aria-label={`${label}: ${pct} percent`}
        className="shrink-0"
      >
        <circle cx={48} cy={48} r={r} fill="none" className="progress-ring-track" strokeWidth={9} />
        <circle
          cx={48}
          cy={48}
          r={r}
          fill="none"
          className="progress-ring-value"
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform="rotate(-90 48 48)"
          style={{ transition: 'stroke-dashoffset 0.9s ease' }}
        />
        <text x={48} y={52} textAnchor="middle" fontSize={18} fontWeight={800} className="progress-ring-text">
          {pct}%
        </text>
      </svg>
      <div>
        <p className="font-bold">{label}</p>
        {sub ? <p className="text-sm text-[#172B29]/60">{sub}</p> : null}
      </div>
    </div>
  );
}

/** Streak flame with a subtle flicker pulse. */
export function StreakFlame({ count, label = 'day streak' }: { count: number; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="animate-flame h-8 w-8"
      >
        <path
          d="M12 2 C12 2 5 8 5 13 a7 7 0 0 0 14 0 C19 8 12 2 12 2 Z M12 21 a3.5 3.5 0 0 1 -3.5 -3.5 c0 -2 1.5 -3 3.5 -5 2 2 3.5 3 3.5 5 A3.5 3.5 0 0 1 12 21 Z"
          fill="#C9F477"
          stroke="#133632"
          strokeWidth={1.4}
          strokeLinejoin="round"
        />
      </svg>
      <span className="text-2xl font-bold tabular-nums">
        {count} <span className="text-base font-semibold">{label}</span>
      </span>
    </span>
  );
}

const CONFETTI_COLORS = ['#C9F477', '#133632', '#7fb89a', '#e6efe9', '#f2c94c', '#ffffff'];

/** CSS-only confetti burst. Deterministic piece placement (no Math.random in render). */
export function Confetti({ show, pieces = 28 }: { show: boolean; pieces?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => {
        const left = (i * 37.7 + 11) % 100;
        const delay = ((i * 0.13) % 1.2).toFixed(2);
        const duration = (2.2 + ((i * 0.29) % 1.4)).toFixed(2);
        const size = 7 + ((i * 5) % 7);
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        const round = i % 3 === 0;
        return { left, delay, duration, size, color, round, key: i };
      }),
    [pieces],
  );
  if (!show) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {items.map((p) => (
        <span
          key={p.key}
          className="confetti-piece absolute top-0"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * (p.round ? 1 : 0.6),
            backgroundColor: p.color,
            borderRadius: p.round ? '50%' : 2,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Shimmer skeleton placeholder. */
export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`skeleton rounded-xl ${className}`} />;
}
