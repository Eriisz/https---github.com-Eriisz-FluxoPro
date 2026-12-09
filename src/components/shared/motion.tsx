'use client';

import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils';
import { useCountUp } from '@/hooks/use-count-up';

/** Bloco que entra com fade + subida suave. `delay` em ms cria o efeito
 *  em cascata quando vários blocos são empilhados. */
export function Enter({
  children,
  delay = 0,
  className,
  style,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn('animate-fluxo-enter', className)}
      style={{ animationDelay: `${delay}ms`, ...style }}
    >
      {children}
    </div>
  );
}

/** Valor em reais com contagem animada. Quando `visible` é falso (saldo
 *  oculto), mostra ••••• sem animar, como já fazia o app. */
export function AnimatedMoney({
  value,
  visible = true,
  className,
}: {
  value: number;
  visible?: boolean;
  className?: string;
}) {
  const animated = useCountUp(visible ? value : 0);
  if (!visible) return <span className={className}>•••••</span>;
  return <span className={className}>{formatCurrency(animated)}</span>;
}
