import type { Account, Commitment, Transaction } from './definitions';
import { buildCardInvoices } from './cards';

/**
 * Motor puro do calendário financeiro: projeção diária de saldo a partir de
 * lançamentos reais, pendências, faturas de cartão e compromissos agendados
 * cadastrados manualmente. Sem Open Finance, sem React, sem Firebase.
 * Datas são dias civis (YYYY-MM-DD) em America/Bahia.
 */

export type CalendarItem = {
  id: string;
  kind: 'transaction' | 'commitment' | 'invoice';
  title: string;
  /** Valor com sinal: positivo entra, negativo sai. */
  amount: number;
  date: string;
  type: 'income' | 'expense';
  statusLabel: string;
  settled: boolean;
  commitmentId?: string;
  occurrenceDate?: string;
  installmentLabel?: string;
  reminderDays?: number;
};

export type CalendarDay = {
  date: string;
  day: number;
  income: number;
  expense: number;
  /** Saldo previsto ao fim do dia. */
  balance: number;
  items: CalendarItem[];
  state: 'folga' | 'aperto' | 'neutro';
};

export type CalendarMonth = {
  year: number;
  month: number; // 0-11
  startingBalance: number;
  endingBalance: number;
  totalIncome: number;
  totalExpense: number;
  lowestBalance: number;
  lowestDate: string;
  days: CalendarDay[];
};

const bahiaDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Bahia', year: 'numeric', month: '2-digit', day: '2-digit',
});

/** Dia civil (YYYY-MM-DD) em America/Bahia; strings YYYY-MM-DD passam intactas. */
export function bahiaDayKey(value: Date | string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = typeof value === 'string' ? new Date(value) : value;
  if (!Number.isFinite(date.getTime())) return '';
  return bahiaDay.format(date);
}

export function isValidDayKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m - 1);
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function key(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function addDays(dayKey: string, days: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return key(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Soma meses prendendo o dia ao último dia do mês (31/jan -> 28/fev -> 31/mar). */
export function addMonthsClamped(dayKey: string, months: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const total = (m - 1) + months;
  const year = y + Math.floor(total / 12);
  const month = ((total % 12) + 12) % 12;
  return key(year, month, Math.min(d, daysInMonth(year, month)));
}

export type CommitmentOccurrence = {
  commitment: Commitment;
  date: string;
  installmentLabel?: string;
  paid: boolean;
  paidTransactionId?: string;
};

/** Expande as ocorrências de um compromisso dentro do intervalo [from, to]. */
export function expandCommitment(commitment: Commitment, from: string, to: string): CommitmentOccurrence[] {
  if (!isValidDayKey(commitment.startDate) || !Number.isFinite(commitment.amount) || commitment.amount <= 0) return [];
  const paid = new Map((commitment.paidOccurrences ?? []).map(item => [item.date, item.transactionId]));
  const installments = commitment.installments;
  const hasInstallments = !!installments && installments.total > 1
    && installments.current >= 1 && installments.current <= installments.total;
  const maxOccurrences = hasInstallments ? installments!.total - installments!.current + 1 : 600;
  const recurrence = hasInstallments ? 'monthly' : commitment.recurrence;
  const end = isValidDayKey(commitment.endDate) ? commitment.endDate! : null;

  const occurrences: CommitmentOccurrence[] = [];
  for (let index = 0; index < maxOccurrences; index++) {
    let date: string;
    if (index === 0) date = commitment.startDate;
    else if (recurrence === 'weekly') date = addDays(commitment.startDate, index * 7);
    else if (recurrence === 'monthly') date = addMonthsClamped(commitment.startDate, index);
    else if (recurrence === 'yearly') date = addMonthsClamped(commitment.startDate, index * 12);
    else break;
    if (end && date > end) break;
    if (date > to) break;
    if (date >= from) {
      occurrences.push({
        commitment,
        date,
        installmentLabel: hasInstallments
          ? `Parcela ${installments!.current + index}/${installments!.total}` : undefined,
        paid: paid.has(date),
        paidTransactionId: paid.get(date),
      });
    }
    if (recurrence === 'none') break;
  }
  return occurrences;
}

function cents(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 100) : 0;
}

export function buildCalendarMonth(input: {
  accounts: Account[];
  transactions: Transaction[];
  commitments: Commitment[];
  year: number;
  month: number; // 0-11
  today?: Date;
}): CalendarMonth {
  const { accounts, transactions, commitments, year, month } = input;
  const monthStart = key(year, month, 1);
  const monthEnd = key(year, month, daysInMonth(year, month));
  const accountMap = new Map(accounts.map(account => [account.id, account]));

  // Saldo inicial: contas que não são cartão + lançamentos baixados antes do mês.
  // Compra de cartão baixada só debita quando a fatura é paga (paidFromAccountId).
  let starting = accounts
    .filter(account => account.type !== 'CartaoCredito')
    .reduce((sum, account) => sum + cents(account.initialBalance), 0);

  const itemsByDay = new Map<string, CalendarItem[]>();
  const push = (item: CalendarItem) => {
    const list = itemsByDay.get(item.date) ?? [];
    list.push(item);
    itemsByDay.set(item.date, list);
  };

  for (const row of transactions) {
    const account = accountMap.get(row.accountId);
    if (!account || !Number.isFinite(row.value) || row.value === 0) continue;
    const settled = row.status === 'PAID' || row.status === 'RECEIVED';
    if (account.type === 'CartaoCredito' && !settled) continue; // entra via fatura no vencimento
    if (settled && account.type === 'CartaoCredito' && !row.paidFromAccountId) continue;
    const date = bahiaDayKey(row.paidAt || row.date);
    if (!date) continue;
    if (settled && date < monthStart) { starting += cents(row.value); continue; }
    if (date < monthStart || date > monthEnd) continue;
    push({
      id: `transaction:${row.id}`, kind: 'transaction', title: row.description,
      amount: cents(row.value) / 100, date, type: row.type, settled,
      statusLabel: settled ? (row.type === 'income' ? 'Recebido' : 'Pago')
        : row.status === 'LATE' ? 'Em atraso' : (row.type === 'income' ? 'A receber' : 'A pagar'),
      commitmentId: row.commitmentId, occurrenceDate: row.commitmentOccurrenceDate,
    });
  }

  // Faturas: o que falta pagar sai no vencimento, uma vez só.
  for (const invoice of buildCardInvoices(accounts, transactions, input.today ?? new Date())) {
    const date = bahiaDayKey(invoice.dueDate);
    if (invoice.remaining <= 0 || date < monthStart || date > monthEnd) continue;
    push({
      id: `invoice:${invoice.id}`, kind: 'invoice',
      title: `Fatura · ${invoice.account.name}`,
      amount: -invoice.remaining, date, type: 'expense', settled: false,
      statusLabel: invoice.state === 'late' ? 'Fatura em atraso' : 'Vencimento da fatura',
    });
  }

  // Compromissos agendados: ocorrência baixada já virou lançamento (não duplica).
  for (const commitment of commitments) {
    for (const occurrence of expandCommitment(commitment, monthStart, monthEnd)) {
      if (occurrence.paid) continue;
      const signed = commitment.type === 'income' ? commitment.amount : -commitment.amount;
      push({
        id: `commitment:${commitment.id}:${occurrence.date}`, kind: 'commitment',
        title: commitment.description, amount: cents(signed) / 100, date: occurrence.date,
        type: commitment.type, settled: false,
        statusLabel: commitment.type === 'income' ? 'A receber (agendado)' : 'A pagar (agendado)',
        commitmentId: commitment.id, occurrenceDate: occurrence.date,
        installmentLabel: occurrence.installmentLabel,
        reminderDays: commitment.reminderDays,
      });
    }
  }

  let balance = starting;
  let totalIncome = 0;
  let totalExpense = 0;
  let lowest = starting;
  let lowestDate = monthStart;
  const days: CalendarDay[] = [];
  for (let day = 1; day <= daysInMonth(year, month); day++) {
    const date = key(year, month, day);
    const items = (itemsByDay.get(date) ?? []).sort((a, b) => b.amount - a.amount);
    let income = 0;
    let expense = 0;
    for (const item of items) {
      balance += cents(item.amount);
      if (item.amount >= 0) income += cents(item.amount); else expense -= cents(item.amount);
    }
    totalIncome += income;
    totalExpense += expense;
    if (balance < lowest) { lowest = balance; lowestDate = date; }
    days.push({
      date, day, income: income / 100, expense: expense / 100,
      balance: balance / 100, items,
      state: balance < 0 ? 'aperto' : items.length ? 'folga' : 'neutro',
    });
  }

  return {
    year, month,
    startingBalance: starting / 100,
    endingBalance: balance / 100,
    totalIncome: totalIncome / 100,
    totalExpense: totalExpense / 100,
    lowestBalance: lowest / 100,
    lowestDate,
    days,
  };
}

/** Compromissos vencendo nos próximos dias (inclui atrasados não baixados). */
export function upcomingCommitments(
  commitments: Commitment[], today: Date = new Date(), horizonDays = 7,
): CommitmentOccurrence[] {
  const todayKey = bahiaDayKey(today);
  const from = addDays(todayKey, -31);
  const to = addDays(todayKey, horizonDays);
  return commitments
    .flatMap(commitment => expandCommitment(commitment, from, to))
    .filter(occurrence => !occurrence.paid)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Compromissos cujo lembrete dispara hoje (vencimento - reminderDays = hoje). */
export function remindersDueToday(commitments: Commitment[], today: Date = new Date()): CommitmentOccurrence[] {
  const todayKey = bahiaDayKey(today);
  return upcomingCommitments(commitments, today, 7)
    .filter(occurrence => addDays(occurrence.date, -(occurrence.commitment.reminderDays ?? 0)) === todayKey
      || occurrence.date === todayKey);
}
