'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { PageHeader } from '@/components/PageHeader';

/** Esqueleto do painel: espelha o layout real (4 cartões de resumo,
 *  2 gráficos e a lista de transações) para o carregamento não dar
 *  aquele salto de conteúdo quando os dados chegam. */
export function DashboardSkeleton() {
  return (
    <div className="dash-stack flex flex-col flex-1">
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-10 w-44" />
      </div>
      <div className="dash-kpis">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="rounded-lg border bg-card p-6">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-4 h-8 w-32 animate-fluxo-shimmer" />
            <Skeleton className="mt-2 h-3 w-40" />
          </div>
        ))}
      </div>
      <Skeleton className="h-16 w-full" />
      <div className="dash-charts">
        <Skeleton className="h-[340px] w-full" />
        <Skeleton className="h-[340px] w-full" />
      </div>
      <Skeleton className="h-48 w-full" />
    </div>
  );
}

/** Esqueleto genérico para as telas de lista (contas, orçamentos,
 *  categorias, metas, histórico): cabeçalho + tabela. */
export function PageSkeleton({ title }: { title: string }) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeader title={title} />
      <div className="rounded-lg border bg-card p-4">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="mt-3 h-8 w-full animate-fluxo-shimmer" />
        <Skeleton className="mt-3 h-8 w-full" />
        <Skeleton className="mt-3 h-8 w-2/3" />
      </div>
    </div>
  );
}
