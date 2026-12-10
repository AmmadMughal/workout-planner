import React from 'react';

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
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const base =
    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-base font-semibold transition-all duration-150 hover:-translate-y-0.5 active:scale-[0.98] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0';
  const styles = {
    primary: 'bg-[#133632] text-white hover:bg-[#0e2a27]',
    secondary: 'bg-white text-[#133632] border border-[#CBDAD2] hover:bg-[#F7FAF7]',
    ghost: 'bg-transparent text-[#133632] hover:bg-[#e6efe9]',
    danger: 'bg-white text-red-800 border border-red-300 hover:bg-red-50',
  } as const;
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={`${base} ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-[#CBDAD2] bg-white p-4 shadow-sm transition-all duration-200 hover:shadow-md ${className}`}>{children}</div>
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
    default: 'bg-[#e6efe9] text-[#172B29]',
    good: 'bg-[#C9F477] text-[#133632]',
    warn: 'bg-amber-100 text-amber-900',
    bad: 'bg-red-100 text-red-900',
    accent: 'bg-[#133632] text-white',
  } as const;
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[13px] font-semibold ${tones[tone]}`}>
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
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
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
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-[#172B29]">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[13px] text-[#172B29]/60">{hint}</span> : null}
    </label>
  );
}

export const inputCls =
  'w-full min-h-[44px] rounded-xl border border-[#CBDAD2] bg-white px-3 py-2 text-base text-[#172B29] placeholder:text-[#172B29]/40';
