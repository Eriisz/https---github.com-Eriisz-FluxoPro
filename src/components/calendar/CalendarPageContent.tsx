'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, CalendarDays, Check, ChevronLeft, ChevronRight, Eye, EyeOff,
  Pencil, Plus, Sparkles, Trash2, TrendingDown, TrendingUp, Undo2,
} from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useData } from '@/context/DataContext';
import { useFirestore, useUser } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, cn } from '@/lib/utils';
import {
  addDays, bahiaDayKey, buildCalendarMonth, upcomingCommitments, type CalendarItem,
} from '@/lib/calendar-engine';
import {
  deleteCommitment, settleCommitmentOccurrence, unsettleCommitmentOccurrence,
} from '@/lib/commitment-writes';
import { buildCommercialIntelligence } from '@/lib/commercial-engine';
import type { Commitment } from '@/lib/definitions';
import { CommitmentDialog, type CommitmentDraft } from './CommitmentDialog';
import { scheduleDueReminders } from '@/lib/native';

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function longDate(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

export function CalendarPageContent() {
  const { accounts, categories, budgets, goals, allTransactions, commitments, isBalanceVisible, toggleBalanceVisibility, isDemo } = useData();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const todayKey = bahiaDayKey(new Date());
  const [cursor, setCursor] = useState(() => {
    const [y, m] = todayKey.split('-').map(Number);
    return { year: y, month: m - 1 };
  });
  const [selected, setSelected] = useState(todayKey);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Commitment | undefined>();
  const [draft, setDraft] = useState<CommitmentDraft | undefined>();
  const [busy, setBusy] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const money = (value: number) => (isBalanceVisible ? formatCurrency(value) : '•••••');

  const calendar = useMemo(() => buildCalendarMonth({
    accounts: accounts ?? [], transactions: allTransactions ?? [],
    commitments: commitments ?? [], year: cursor.year, month: cursor.month,
  }), [accounts, allTransactions, commitments, cursor]);

  const upcoming = useMemo(
    () => upcomingCommitments(commitments ?? [], new Date(), 7),
    [commitments],
  );

  const suggestions = useMemo(() => {
    if (!allTransactions?.length) return [];
    const intelligence = buildCommercialIntelligence({
      accounts: accounts ?? [], categories: categories ?? [], budgets: budgets ?? [],
      goals: goals ?? [], transactions: allTransactions,
    });
    const existing = new Set((commitments ?? []).map(item => item.description.trim().toLowerCase()));
    return intelligence.recurrences
      .filter(item => !existing.has(item.description.trim().toLowerCase()))
      .slice(0, 3);
  }, [accounts, categories, budgets, goals, allTransactions, commitments]);

  // Lembretes locais no app Android (na web, scheduleDueReminders retorna 0).
  useEffect(() => {
    if (isDemo || !commitments?.length) return;
    const occurrences = upcomingCommitments(commitments, new Date(), 30)
      .filter(occurrence => occurrence.date >= todayKey);
    void scheduleDueReminders(occurrences.map(occurrence => {
      const remindDate = addDays(occurrence.date, -(occurrence.commitment.reminderDays ?? 0));
      const seed = `${occurrence.commitment.id}:${occurrence.date}`;
      let hash = 0;
      for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) % 2000000000;
      return {
        id: hash + 1,
        title: occurrence.commitment.type === 'income' ? 'Valor a receber' : 'Conta a vencer',
        body: `${occurrence.commitment.description} · ${formatCurrency(occurrence.commitment.amount)} em ${occurrence.date.split('-').reverse().join('/')}`,
        at: `${remindDate}T12:00:00.000Z`,
      };
    }));
  }, [commitments, isDemo, todayKey]);

  const firstWeekday = new Date(Date.UTC(cursor.year, cursor.month, 1)).getUTCDay();
  const selectedDay = calendar.days.find(day => day.date === selected);
  const commitmentById = new Map((commitments ?? []).map(item => [item.id, item]));

  function moveMonth(delta: number) {
    const total = cursor.year * 12 + cursor.month + delta;
    const year = Math.floor(total / 12);
    const month = ((total % 12) + 12) % 12;
    setCursor({ year, month });
    const day = Math.min(Number(selected.slice(8)), new Date(Date.UTC(year, month + 1, 0)).getUTCDate());
    setSelected(`${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }

  function goToday() {
    const [y, m] = todayKey.split('-').map(Number);
    setCursor({ year: y, month: m - 1 });
    setSelected(todayKey);
  }

  function onGridKeyDown(event: React.KeyboardEvent) {
    const deltas: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    const delta = deltas[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = addDays(selected, delta);
    setSelected(next);
    const [y, m] = next.split('-').map(Number);
    if (y !== cursor.year || m - 1 !== cursor.month) setCursor({ year: y, month: m - 1 });
    requestAnimationFrame(() => {
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus();
    });
  }

  async function act(key: string, action: () => Promise<void>, success: string) {
    if (isDemo || !user) { toast({ title: 'Demonstração', description: 'Crie uma conta para usar o calendário de verdade.' }); return; }
    setBusy(key);
    try { await action(); toast({ title: success }); }
    catch (err) { toast({ variant: 'destructive', title: 'Não foi possível concluir', description: err instanceof Error ? err.message : undefined }); }
    finally { setBusy(null); }
  }

  function itemActions(item: CalendarItem) {
    if (item.kind !== 'commitment' || !item.commitmentId || !item.occurrenceDate) return null;
    const commitment = commitmentById.get(item.commitmentId);
    if (!commitment) return null;
    const key = item.id;
    return (
      <span className="flex shrink-0 gap-1">
        <Button size="sm" variant="outline" disabled={busy === key}
          onClick={() => act(key, () => settleCommitmentOccurrence(firestore, user!.uid, commitment, item.occurrenceDate!, accounts ?? []).then(() => undefined),
            item.type === 'income' ? 'Recebido e lançado' : 'Pago e lançado')}>
          <Check className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
          {item.type === 'income' ? 'Recebi' : 'Paguei'}
        </Button>
        <Button size="icon" variant="ghost" aria-label={`Editar ${item.title}`}
          onClick={() => { setEditing(commitment); setDraft(undefined); setDialogOpen(true); }}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button size="icon" variant="ghost" aria-label={`Excluir ${item.title}`} disabled={busy === key}
          onClick={() => act(key, () => deleteCommitment(firestore, user!.uid, commitment.id), 'Compromisso excluído')}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </span>
    );
  }

  const settledCommitmentItems = (selectedDay?.items ?? []).filter(item => item.kind === 'transaction' && item.commitmentId);

  return (
    <div className="space-y-6">
      <PageHeader title="Calendário financeiro">
        <Button variant="outline" onClick={toggleBalanceVisibility} aria-pressed={!isBalanceVisible}>
          {isBalanceVisible ? <EyeOff className="mr-2 h-4 w-4" aria-hidden="true" /> : <Eye className="mr-2 h-4 w-4" aria-hidden="true" />}
          {isBalanceVisible ? 'Esconder valores' : 'Mostrar valores'}
        </Button>
        <Button onClick={() => { setEditing(undefined); setDraft({ startDate: selected }); setDialogOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" /> Novo compromisso
        </Button>
      </PageHeader>
      <p className="-mt-3 text-sm text-muted-foreground">
        Quanto entra, quanto sai e quanto sobra em cada dia — com os compromissos que você agenda, sem conectar banco.
      </p>

      <section aria-label="Resumo do mês" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: 'Saldo inicial', value: calendar.startingBalance },
          { label: 'Entradas previstas', value: calendar.totalIncome },
          { label: 'Saídas previstas', value: -calendar.totalExpense },
          { label: 'Saldo final previsto', value: calendar.endingBalance },
          { label: `Menor saldo (${longDate(calendar.lowestDate)})`, value: calendar.lowestBalance },
        ].map(card => (
          <Card key={card.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{card.label}</p>
              <p className={cn('mt-1 text-lg font-semibold', card.value < 0 && 'text-destructive')}>{money(card.value)}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      {upcoming.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CalendarDays className="h-4 w-4" aria-hidden="true" /> Próximos 7 dias
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {upcoming.map(occurrence => (
                <li key={`${occurrence.commitment.id}:${occurrence.date}`} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    <span className="font-medium">{occurrence.commitment.description}</span>
                    {occurrence.installmentLabel && <span className="text-muted-foreground"> · {occurrence.installmentLabel}</span>}
                    <span className={cn('ml-2', occurrence.date < todayKey ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                      {occurrence.date < todayKey ? `atrasado desde ${longDate(occurrence.date)}`
                        : occurrence.date === todayKey ? 'hoje' : longDate(occurrence.date)}
                    </span>
                  </span>
                  <span className={occurrence.commitment.type === 'income' ? 'font-medium text-emerald-700 dark:text-emerald-400' : 'font-medium'}>
                    {occurrence.commitment.type === 'income' ? '+' : '−'} {money(occurrence.commitment.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="capitalize">{MONTHS[cursor.month]} de {cursor.year}</CardTitle>
            <div className="flex gap-1">
              <Button size="icon" variant="outline" aria-label="Mês anterior" onClick={() => moveMonth(-1)}>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" onClick={goToday}>Hoje</Button>
              <Button size="icon" variant="outline" aria-label="Próximo mês" onClick={() => moveMonth(1)}>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-2 grid grid-cols-7 text-center text-xs font-medium text-muted-foreground" aria-hidden="true">
              {WEEKDAYS.map(day => <span key={day} className="py-1 capitalize">{day}</span>)}
            </div>
            <div ref={gridRef} role="grid" aria-label={`Calendário de ${MONTHS[cursor.month]} de ${cursor.year}`}
              className="grid grid-cols-7 gap-1" onKeyDown={onGridKeyDown}>
              {Array.from({ length: firstWeekday }).map((_, index) => <span key={`blank-${index}`} aria-hidden="true" />)}
              {calendar.days.map(day => (
                <button
                  key={day.date} type="button" data-date={day.date}
                  onClick={() => setSelected(day.date)}
                  aria-pressed={selected === day.date}
                  aria-label={`${longDate(day.date)}: saldo previsto ${money(day.balance)}${day.state === 'aperto' ? ', aperto' : day.state === 'folga' ? ', folga' : ''}${day.date === todayKey ? ', hoje' : ''}`}
                  className={cn(
                    'min-h-[76px] rounded-lg border p-1.5 text-left align-top transition-colors motion-reduce:transition-none',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    selected === day.date ? 'border-primary ring-1 ring-primary' : 'border-border hover:bg-accent/50',
                    day.date === todayKey && 'bg-accent/60',
                  )}
                >
                  <span className="flex items-center justify-between text-xs font-semibold">
                    {day.day}
                    {day.state === 'aperto' && <AlertTriangle className="h-3.5 w-3.5 text-destructive" aria-hidden="true" />}
                    {day.state === 'folga' && <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />}
                  </span>
                  {day.income > 0 && (
                    <span className="mt-1 flex items-center gap-0.5 text-[10px] leading-tight text-emerald-700 dark:text-emerald-400">
                      <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />{money(day.income)}
                    </span>
                  )}
                  {day.expense > 0 && (
                    <span className="flex items-center gap-0.5 text-[10px] leading-tight text-destructive">
                      <TrendingDown className="h-3 w-3 shrink-0" aria-hidden="true" />{money(day.expense)}
                    </span>
                  )}
                  <span className={cn('mt-1 block text-[10px] font-medium leading-tight', day.balance < 0 && 'text-destructive')}>
                    {money(day.balance)}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              <Check className="mr-1 inline h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" /> folga ·
              <AlertTriangle className="mx-1 inline h-3.5 w-3.5 text-destructive" aria-hidden="true" /> aperto (saldo previsto negativo).
              Use as setas do teclado para navegar entre os dias.
            </p>
          </CardContent>
        </Card>

        <Card aria-label={`Detalhes de ${longDate(selected)}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base capitalize">{longDate(selected)}</CardTitle>
            {selectedDay && (
              <p className="text-sm text-muted-foreground">
                Entradas {money(selectedDay.income)} · Saídas {money(selectedDay.expense)} ·{' '}
                Saldo previsto <span className={cn('font-semibold text-foreground', selectedDay.balance < 0 && 'text-destructive')}>{money(selectedDay.balance)}</span>
                {selectedDay.state === 'aperto' ? ' (aperto)' : selectedDay.state === 'folga' ? ' (folga)' : ''}
              </p>
            )}
          </CardHeader>
          <CardContent>
            {!selectedDay?.items.length ? (
              <p className="text-sm text-muted-foreground">
                Nada previsto neste dia. Agende um compromisso para ele entrar na projeção.
              </p>
            ) : (
              <ul className="divide-y">
                {selectedDay.items.map(item => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block font-medium">{item.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {item.statusLabel}{item.installmentLabel ? ` · ${item.installmentLabel}` : ''}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className={cn('font-medium', item.amount >= 0 && 'text-emerald-700 dark:text-emerald-400')}>
                        {item.amount >= 0 ? '+' : '−'} {money(Math.abs(item.amount))}
                      </span>
                      {itemActions(item)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {settledCommitmentItems.map(item => {
              const commitment = item.commitmentId ? commitmentById.get(item.commitmentId) : undefined;
              if (!commitment || !item.occurrenceDate) return null;
              return (
                <Button key={`undo-${item.id}`} size="sm" variant="ghost" className="mt-2"
                  disabled={busy === item.id}
                  onClick={() => act(item.id, () => unsettleCommitmentOccurrence(firestore, user!.uid, commitment, item.occurrenceDate!), 'Baixa desfeita')}>
                  <Undo2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> Desfazer baixa de {item.title}
                </Button>
              );
            })}
            <Button variant="outline" className="mt-4 w-full"
              onClick={() => { setEditing(undefined); setDraft({ startDate: selected }); setDialogOpen(true); }}>
              <Plus className="mr-2 h-4 w-4" aria-hidden="true" /> Agendar neste dia
            </Button>
          </CardContent>
        </Card>
      </div>

      {suggestions.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Recorrências detectadas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-3 text-sm text-muted-foreground">
              Vimos esses gastos se repetindo nos seus lançamentos. Transforme em compromisso com um toque — nada é criado automaticamente.
            </p>
            <ul className="divide-y">
              {suggestions.map(suggestion => (
                <li key={suggestion.description} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span>
                    <span className="font-medium">{suggestion.description}</span>
                    <span className="text-muted-foreground"> · {suggestion.kind} · cerca de {money(Math.abs(suggestion.amount))}/mês</span>
                  </span>
                  <Button size="sm" variant="outline" onClick={() => {
                    setEditing(undefined);
                    setDraft({
                      description: suggestion.description,
                      amount: Math.abs(suggestion.amount),
                      type: 'expense',
                      startDate: bahiaDayKey(suggestion.nextExpectedDate),
                      recurrence: 'monthly',
                      reminderDays: 3,
                    });
                    setDialogOpen(true);
                  }}>
                    Agendar
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        A projeção usa seus lançamentos, pendências, faturas e compromissos agendados. Sem conexão bancária,
        ela só fica completa com o que você cadastra aqui.
      </p>

      <CommitmentDialog open={dialogOpen} onOpenChange={setDialogOpen} existing={editing} draft={draft} />
    </div>
  );
}
