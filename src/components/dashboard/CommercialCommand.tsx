'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, BrainCircuit } from 'lucide-react';
import { useData } from '@/context/DataContext';
import { buildCommercialIntelligence } from '@/lib/commercial-engine';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function CommercialCommand() {
  const { accounts, categories, budgets, goals, allTransactions, isBalanceVisible } = useData();
  const intelligence = useMemo(
    () =>
      buildCommercialIntelligence({
        accounts,
        categories,
        budgets,
        goals,
        transactions: allTransactions,
      }),
    [accounts, categories, budgets, goals, allTransactions],
  );
  const money = (value: number) => (isBalanceVisible ? formatCurrency(value) : '•••••');
  const nextAction = intelligence.nextActions[0];

  return (
    <Card className="luxury-card overflow-hidden">
      <CardContent className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <BrainCircuit className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-headline text-xl font-bold">Comando financeiro</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Inteligência comercial sobre os seus números, em tempo real.
              </p>
            </div>
          </div>
          <Button asChild variant="outline">
            <Link href="/inteligencia">
              Abrir inteligência
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl border border-primary/10 bg-background/60 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Score de saúde</dt>
            <dd className="mt-1 text-2xl font-bold">
              {intelligence.hasData ? intelligence.score : '—'}
              <span className="ml-1 text-sm font-medium text-muted-foreground">{intelligence.scoreLabel}</span>
            </dd>
          </div>
          <div className="rounded-xl border border-primary/10 bg-background/60 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Seguro para gastar</dt>
            <dd className="mt-1 text-2xl font-bold">{money(intelligence.safeToSpend)}</dd>
            <dd className="text-xs text-muted-foreground">{money(intelligence.safeToSpendPerDay)} por dia</dd>
          </div>
          <div className="rounded-xl border border-primary/10 bg-background/60 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Fôlego de caixa</dt>
            <dd className="mt-1 text-2xl font-bold">
              {intelligence.hasData ? `${intelligence.runwayMonths.toLocaleString('pt-BR')} meses` : '—'}
            </dd>
            <dd className="text-xs text-muted-foreground">de despesas médias cobertas</dd>
          </div>
          <div className="rounded-xl border border-primary/10 bg-background/60 p-4">
            <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Próxima ação</dt>
            <dd className="mt-1 text-base font-bold leading-snug">{nextAction?.title || 'Mantenha o ritmo'}</dd>
            {nextAction?.impactAmount ? (
              <dd className="text-xs text-muted-foreground">Impacto estimado: {money(nextAction.impactAmount)}</dd>
            ) : null}
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
