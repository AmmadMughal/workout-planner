import React from 'react';
import Link from 'next/link';

const BTN_BASE =
  'inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-base font-semibold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0';
const BTN_STYLES = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  ghost: 'btn-ghost',
  danger: 'btn-danger',
} as const;
export type BtnVariant = keyof typeof BTN_STYLES;

export function Btn({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled,
  className = '',
  ariaLabel,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: BtnVariant;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`${BTN_BASE} ${BTN_STYLES[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

/** A link that looks like a button — one interactive element, not a button
 *  nested inside an anchor. */
export function BtnLink({
  href,
  children,
  variant = 'primary',
  className = '',
  ariaLabel,
}: {
  href: string;
  children: React.ReactNode;
  variant?: BtnVariant;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <Link href={href} aria-label={ariaLabel} className={`${BTN_BASE} ${BTN_STYLES[variant]} ${className}`}>
      {children}
    </Link>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 rounded-2xl border border-[#CBDAD2] bg-white p-4 shadow-sm transition-all duration-200 hover:shadow-md ${className}`}>{children}</div>
  );
}

export function Chip({
  children,
  tone = 'default',
}: {
  children: React.ReactNode;
  tone?: 'default' | 'good' | 'warn' | 'bad' | 'accent';
}) {
  const tones = {
    default: 'chip-default',
    good: 'chip-good',
    warn: 'chip-warn',
    bad: 'chip-bad',
    accent: 'chip-accent',
  } as const;
  return (
    <span className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[13px] font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-4">
      <h1 className="text-[28px] leading-tight font-bold text-[#172B29] sm:text-[36px]">{title}</h1>
      {sub ? <p className="mt-1 text-base text-[#172B29]/70">{sub}</p> : null}
    </div>
  );
}

export function EmptyState({ title, body, action, art }: { title: string; body: string; action?: React.ReactNode; art?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#CBDAD2] bg-white p-6 text-center">
      {art ? <div className="animate-fade-up mb-2">{art}</div> : null}
      <p className="text-lg font-semibold text-[#172B29]">{title}</p>
      <p className="mt-1 text-base text-[#172B29]/70">{body}</p>
      {action ? <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div> : null}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-semibold text-[#172B29]">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[13px] text-[#172B29]/60">{hint}</span> : null}
    </label>
  );
}

export const inputCls =
  'w-full min-h-[44px] rounded-xl border border-[#CBDAD2] bg-white px-3 py-2 text-base text-[#172B29] placeholder:text-[#172B29]/60';
