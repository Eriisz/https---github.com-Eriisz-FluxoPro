'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowRight, CalendarDays } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useData } from '@/context/DataContext';
import { formatCurrency, cn } from '@/lib/utils';
import { bahiaDayKey, buildCalendarMonth, upcomingCommitments } from '@/lib/calendar-engine';

export function CalendarSummary() {
  const { accounts, allTransactions, commitments, isBalanceVisible } = useData();
  const todayKey = bahiaDayKey(new Date());
  const [year, month] = todayKey.split('-').map(Number);
  const calendar = buildCalendarMonth({
    accounts: accounts ?? [], transactions: allTransactions ?? [],
    commitments: commitments ?? [], year, month: month - 1,
  });
  const next = upcomingCommitments(commitments ?? [], new Date(), 30)[0];
  const money = (value: number) => (isBalanceVisible ? formatCurrency(value) : '•••••');
  const lowestDay = Number(calendar.lowestDate.slice(8));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <CalendarDays className="h-4 w-4" aria-hidden="true" /> Calendário financeiro
        </CardTitle>
        <Button asChild size="sm" variant="outline">
          <Link href="/calendario">Abrir <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" /></Link>
        </Button>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <p className="text-xs text-muted-foreground">Saldo final previsto no mês</p>
          <p className={cn('mt-1 font-semibold', calendar.endingBalance < 0 && 'text-destructive')}>{money(calendar.endingBalance)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Menor saldo previsto</p>
          <p className={cn('mt-1 flex items-center gap-1 font-semibold', calendar.lowestBalance < 0 && 'text-destructive')}>
            {calendar.lowestBalance < 0 && <AlertTriangle className="h-4 w-4" aria-hidden="true" />}
            {money(calendar.lowestBalance)} <span className="font-normal text-muted-foreground">no dia {lowestDay}</span>
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Próximo vencimento agendado</p>
          <p className="mt-1 font-semibold">
            {next
              ? <>{next.commitment.description} · {money(next.commitment.amount)} <span className="font-normal text-muted-foreground">({next.date.split('-').reverse().join('/')})</span></>
              : 'Nenhum compromisso agendado'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
