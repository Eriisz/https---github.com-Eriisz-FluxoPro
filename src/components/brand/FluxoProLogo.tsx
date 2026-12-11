import { cn } from '@/lib/utils';

/**
 * Marca FluxoPro: um "F" construído com duas correntes de fluxo que sobem
 * e convergem — entrada, movimento e crescimento em um só símbolo.
 * Legível de 16px ao outdoor, sem depender de fonte.
 */
export function FluxoProMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      role="img"
      aria-label="FluxoPro"
      className={cn('h-9 w-9 shrink-0', className)}
    >
      <defs>
        <linearGradient id="fluxopro-mark-gradient" x1="6" y1="42" x2="42" y2="6" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8a6414" />
          <stop offset="55%" stopColor="#c9971c" />
          <stop offset="100%" stopColor="#f2c94c" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="12" fill="#14100a" />
      <rect x="2" y="2" width="44" height="44" rx="12" fill="none" stroke="url(#fluxopro-mark-gradient)" strokeOpacity="0.55" strokeWidth="1.5" />
      {/* Haste do F como corrente ascendente */}
      <path
        d="M15 38 V15.5 C15 12.5 17.4 10 20.4 10 H35"
        fill="none"
        stroke="url(#fluxopro-mark-gradient)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Barra do meio como fluxo que atravessa e sobe */}
      <path
        d="M15 24.5 H27.5 C31 24.5 33.5 22.6 34.8 19.5"
        fill="none"
        stroke="url(#fluxopro-mark-gradient)"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* Ponto de convergência */}
      <circle cx="35" cy="10" r="3.2" fill="#f2c94c" />
    </svg>
  );
}

export function FluxoProLogo({
  className,
  markClassName,
  showTagline = false,
}: {
  className?: string;
  markClassName?: string;
  showTagline?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <FluxoProMark className={markClassName} />
      <span className="flex flex-col leading-none">
        <span className="font-headline text-2xl font-bold tracking-tight text-foreground">
          Fluxo<span className="text-primary">Pro</span>
        </span>
        {showTagline ? (
          <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Seu dinheiro em fluxo
          </span>
        ) : null}
      </span>
    </span>
  );
}
