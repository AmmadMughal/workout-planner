/**
 * Inline SVG illustrations — no external assets.
 * HeroIllustration: animated lifting scene for the landing hero.
 * EmptyArt: small illustrations for empty states (workout / meals / progress / plan).
 */

export function HeroIllustration() {
  return (
    <svg
      viewBox="0 0 320 190"
      role="img"
      aria-label="Illustration of a person lifting a dumbbell"
      className="h-auto w-full"
    >
      <defs>
        <linearGradient id="hero-blob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C9F477" />
          <stop offset="100%" stopColor="#7fb89a" />
        </linearGradient>
      </defs>
      <circle cx={160} cy={95} r={82} fill="url(#hero-blob)" opacity={0.35} />
      <circle cx={60} cy={40} r={10} fill="#C9F477" opacity={0.8} className="animate-float" />
      <circle cx={268} cy={52} r={7} fill="#C9F477" opacity={0.8} className="animate-float-slow" />
      <circle cx={282} cy={140} r={12} fill="#ffffff" opacity={0.25} className="animate-float-x" />
      {/* ground */}
      <line x1={40} y1={168} x2={280} y2={168} stroke="#ffffff" strokeWidth={3} strokeLinecap="round" opacity={0.5} />
      {/* figure: squat with dumbbells, gently bobbing */}
      <g className="animate-float-slow" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <circle cx={160} cy={52} r={13} />
        <polyline points="160,66 156,104" />
        <polyline points="156,104 138,132 138,166" />
        <polyline points="156,104 176,132 176,166" />
        <polyline points="158,74 132,92" />
        <polyline points="162,74 188,92" />
      </g>
      {/* dumbbells */}
      <g fill="#C9F477" stroke="#133632" strokeWidth={2}>
        <rect x={118} y={84} width={14} height={22} rx={4} className="animate-float" />
        <rect x={188} y={84} width={14} height={22} rx={4} className="animate-float-slow" />
      </g>
      {/* sparkles */}
      <g fill="#C9F477">
        <path d="M96 84 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 z" className="animate-float" />
        <path d="M232 108 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 z" className="animate-float-slow" />
      </g>
    </svg>
  );
}

export function EmptyArt({ variant }: { variant: 'workout' | 'meals' | 'progress' | 'plan' }) {
  const stroke = '#133632';
  if (variant === 'meals') {
    return (
      <svg viewBox="0 0 120 80" role="img" aria-label="Empty plate illustration" className="mx-auto h-20 w-auto">
        <circle cx={60} cy={42} r={30} fill="none" stroke={stroke} strokeWidth={4} />
        <circle cx={60} cy={42} r={18} fill="#C9F477" opacity={0.6} stroke={stroke} strokeWidth={3} />
        <line x1={18} y1={20} x2={18} y2={64} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
        <line x1={102} y1={20} x2={102} y2={64} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
        <line x1={14} y1={24} x2={22} y2={24} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
        <line x1={98} y1={24} x2={106} y2={24} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 'progress') {
    return (
      <svg viewBox="0 0 120 80" role="img" aria-label="Rising chart illustration" className="mx-auto h-20 w-auto">
        <line x1={14} y1={68} x2={108} y2={68} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
        <rect x={24} y={48} width={14} height={20} rx={3} fill="#e6efe9" stroke={stroke} strokeWidth={3} />
        <rect x={48} y={36} width={14} height={32} rx={3} fill="#C9F477" stroke={stroke} strokeWidth={3} />
        <rect x={72} y={22} width={14} height={46} rx={3} fill="#133632" stroke={stroke} strokeWidth={3} />
        <polyline points="24,44 55,30 86,14" fill="none" stroke={stroke} strokeWidth={3} strokeLinecap="round" />
        <circle cx={98} cy={12} r={4} fill="#C9F477" stroke={stroke} strokeWidth={2.5} />
      </svg>
    );
  }
  if (variant === 'plan') {
    return (
      <svg viewBox="0 0 120 80" role="img" aria-label="Calendar illustration" className="mx-auto h-20 w-auto">
        <rect x={22} y={16} width={76} height={54} rx={8} fill="none" stroke={stroke} strokeWidth={4} />
        <line x1={22} y1={32} x2={98} y2={32} stroke={stroke} strokeWidth={3} />
        <line x1={40} y1={10} x2={40} y2={22} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
        <line x1={80} y1={10} x2={80} y2={22} stroke={stroke} strokeWidth={4} strokeLinecap="round" />
        <rect x={32} y={42} width={12} height={12} rx={3} fill="#C9F477" stroke={stroke} strokeWidth={2.5} />
        <rect x={54} y={42} width={12} height={12} rx={3} fill="#e6efe9" stroke={stroke} strokeWidth={2.5} />
        <rect x={76} y={42} width={12} height={12} rx={3} fill="#e6efe9" stroke={stroke} strokeWidth={2.5} />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 80" role="img" aria-label="Dumbbell illustration" className="mx-auto h-20 w-auto">
      <rect x={18} y={26} width={12} height={28} rx={4} fill="#133632" />
      <rect x={32} y={32} width={10} height={16} rx={3} fill="#133632" />
      <rect x={78} y={32} width={10} height={16} rx={3} fill="#133632" />
      <rect x={90} y={26} width={12} height={28} rx={4} fill="#133632" />
      <rect x={42} y={36} width={36} height={8} rx={4} fill="#C9F477" stroke={stroke} strokeWidth={2.5} />
      <circle cx={60} cy={18} r={5} fill="#C9F477" stroke={stroke} strokeWidth={2.5} className="animate-float" />
    </svg>
  );
}
