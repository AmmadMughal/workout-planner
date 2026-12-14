'use client';

import { useEffect, useRef, useState } from 'react';
import { Btn } from './ui';
import { getCurrentAccountId } from '@/lib/store';
import { LEGACY_TIMER_KEY, parseStoredTimer, timerStorageKey } from '@/lib/security';

/**
 * Rest timer with a stored deadline, so it survives screen lock / sleep.
 * State: { deadline: number (epoch ms), remainingMs: number, paused: bool, totalSeconds: number }
 */
export function RestTimer({ defaultSeconds = 90, onDone }: { defaultSeconds?: number; onDone?: () => void }) {
  // Restore a persisted timer (stored deadline survives screen lock / sleep).
  // Timer state is scoped to the current local profile; a valid legacy
  // unscoped timer is adopted once and removed on the next save.
  const [timerKey] = useState(() => timerStorageKey(getCurrentAccountId()));
  const [saved] = useState(() => {
    try {
      return (
        parseStoredTimer(window.localStorage.getItem(timerKey)) ??
        parseStoredTimer(window.localStorage.getItem(LEGACY_TIMER_KEY))
      );
    } catch {
      return null;
    }
  });
  const [deadline, setDeadline] = useState<number | null>(() =>
    saved && !saved.paused && saved.deadline > Date.now() ? saved.deadline : null,
  );
  const [remainingMs, setRemainingMs] = useState(() =>
    saved?.paused ? saved.remainingMs : defaultSeconds * 1000,
  );
  const [paused, setPaused] = useState(() => Boolean(saved?.paused));
  const [totalSeconds, setTotalSeconds] = useState(() =>
    saved ? Math.max(defaultSeconds, Math.ceil((saved.deadline - Date.now()) / 1000), Math.ceil(saved.remainingMs / 1000)) : defaultSeconds,
  );
  const [running, setRunning] = useState(() =>
    Boolean(saved && (saved.paused || saved.deadline > Date.now())),
  );
  const doneRef = useRef(false);

  useEffect(() => {
    if (!running || paused || deadline === null) return;
    const tick = () => {
      const left = deadline - Date.now();
      setRemainingMs(Math.max(0, left));
      if (left <= 0 && !doneRef.current) {
        doneRef.current = true;
        setRunning(false);
        onDone?.();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [running, paused, deadline, onDone]);

  useEffect(() => {
    if (!running) return;
    try {
      window.localStorage.setItem(
        timerKey,
        JSON.stringify({ deadline: deadline ?? Date.now() + remainingMs, remainingMs, paused }),
      );
      window.localStorage.removeItem(LEGACY_TIMER_KEY);
    } catch {
      // ignore
    }
  }, [running, deadline, remainingMs, paused, timerKey]);

  const start = (seconds: number) => {
    doneRef.current = false;
    // eslint-disable-next-line react-hooks/purity -- event handler, not render: stamping the deadline when the user starts the timer.
    const dl = Date.now() + seconds * 1000;
    setDeadline(dl);
    setTotalSeconds(seconds);
    setRemainingMs(seconds * 1000);
    setPaused(false);
    setRunning(true);
  };

  const pause = () => {
    setRemainingMs(Math.max(0, (deadline ?? Date.now()) - Date.now()));
    setPaused(true);
  };

  const resume = () => {
    doneRef.current = false;
    setDeadline(Date.now() + remainingMs);
    setPaused(false);
  };

  const extend = (seconds: number) => {
    if (paused) {
      setRemainingMs((r) => Math.min(86_400_000, r + seconds * 1000));
    } else {
      setDeadline((d) => Math.min(Date.now() + 86_400_000, (d ?? Date.now()) + seconds * 1000));
    }
  };

  const dismiss = () => {
    setRunning(false);
    setDeadline(null);
    setPaused(false);
    setRemainingMs(defaultSeconds * 1000);
    try {
      window.localStorage.removeItem(timerKey);
      window.localStorage.removeItem(LEGACY_TIMER_KEY);
    } catch {
      // ignore
    }
  };

  const total = Math.ceil(remainingMs / 1000);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  // Animated countdown ring: fraction of the timer still remaining.
  const ringR = 24;
  const ringC = 2 * Math.PI * ringR;
  const ringFraction = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingMs / (totalSeconds * 1000))) : 0;

  if (!running) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-[#172B29]">Rest timer</span>
        {[60, 90, 120, 180].map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => start(s)}
            className="min-h-[44px] rounded-full border border-[#CBDAD2] bg-white px-3 text-sm font-semibold text-[#133632] hover:bg-[#C9F477]"
          >
            {s >= 60 ? `${s / 60} min` : `${s}s`}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      role="timer"
      aria-live="polite"
      aria-label={`Rest timer, ${mm} minutes ${ss} seconds remaining${paused ? ', paused' : ''}`}
      className="flex flex-wrap items-center gap-3 rounded-xl bg-[#133632] p-3 text-white"
    >
      <span className="relative flex h-16 w-16 shrink-0 items-center justify-center" aria-hidden="true">
        <svg width={64} height={64} viewBox="0 0 64 64" className="-rotate-90">
          <circle cx={32} cy={32} r={ringR} fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth={5} />
          <circle
            cx={32}
            cy={32}
            r={ringR}
            fill="none"
            stroke="#C9F477"
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={ringC}
            strokeDashoffset={ringC * (1 - ringFraction)}
            style={{ transition: 'stroke-dashoffset 0.25s linear' }}
          />
        </svg>
        <span className="absolute text-sm font-bold tabular-nums">{mm}:{ss}</span>
      </span>
      <span className="text-sm">{paused ? 'Paused' : 'Rest — breathe, then go again.'}</span>
      <div className="ml-auto flex gap-2">
        {paused ? (
          <Btn variant="secondary" onClick={resume} className="min-h-[40px] px-3 text-sm">
            Resume
          </Btn>
        ) : (
          <Btn variant="secondary" onClick={pause} className="min-h-[40px] px-3 text-sm">
            Pause
          </Btn>
        )}
        <Btn variant="secondary" onClick={() => extend(30)} className="min-h-[40px] px-3 text-sm">
          +30s
        </Btn>
        <Btn variant="ghost" onClick={dismiss} className="min-h-[40px] px-3 text-sm !text-white">
          Dismiss
        </Btn>
      </div>
    </div>
  );
}
