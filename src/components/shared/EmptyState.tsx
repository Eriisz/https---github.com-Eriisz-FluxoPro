'use client';

import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Enter } from '@/components/shared/motion';

/** Estado vazio padronizado: ícone, título, texto e ação opcional. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Enter className={className}>
      <Card className="luxury-card flex flex-col items-center justify-center border-2 border-dashed px-4 py-12 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          {icon}
        </div>
        <h2 className="font-headline text-2xl font-semibold">{title}</h2>
        <p className="mt-2 mb-4 max-w-sm text-muted-foreground">{description}</p>
        {action}
      </Card>
    </Enter>
  );
}
