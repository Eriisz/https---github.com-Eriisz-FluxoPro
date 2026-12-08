/**
 * Rota da integração Muse ↔ FluxoPro.
 *
 * POST /api/muse
 * Header obrigatório: `x-muse-api-key: <MUSE_API_KEY>`
 * Body JSON: { "action": "summary" | "list_transactions" | "add_transaction"
 *   | "goals" | "add_goal_contribution" | "alerts", ...parâmetros da ação }
 *
 * Segurança:
 * - Sem a chave secreta (env MUSE_API_KEY) a rota responde 401 e não lê nada.
 * - Tudo fica restrito a um único usuário (env MUSE_USER_ID). O Admin SDK
 *   ignora as firestore.rules, por isso essa trava existe aqui, no código.
 * - A rota só registra lançamentos no FluxoPro. Ela NÃO move dinheiro,
 *   NÃO paga Pix nem boleto e NÃO acessa conta de banco — o FluxoPro é uma
 *   ferramenta de organização, não uma instituição financeira.
 *
 * Autenticação do Admin SDK: conta de serviço do Firebase, via env vars
 * FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY
 * (ver src/lib/muse-admin.ts e docs/muse-integration.md).
 */
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb, getMuseUserId, isValidMuseApiKey, getMuseConfig } from '@/lib/muse-admin';
import type { Account, Budget, Category, Goal, Transaction } from '@/lib/definitions';
import {
  belongsToMonth,
  buildInsights,
  EMPTY_FILTERS,
  filterTransactions,
  normalizeText,
  sumMonthlyPendingExpenses,
} from '@/lib/finance-engine';
import { buildCashFlowForecast } from '@/lib/finance-forecast';
import { accountBalance, buildCardInvoices, prepareCardTransaction } from '@/lib/cards';
import { buildReminders, defaultReminderSettings } from '@/lib/reminders';
import { budgetProgress } from '@/lib/budgets';
import { contributionTotal, getGoalProgress } from '@/lib/goals';
import {
  buildTransactions,
  transactionFormSchema,
  type TransactionFormValues,
} from '@/lib/transactions';
import { parseMoney } from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MONTH_RE = /^\d{4}-\d{2}$/;
const SAVINGS_MONTHLY_TARGET = 200;
const SAVINGS_ACTIVE_FROM = '2027-01';

const actionSchema = z.object({
  action: z.enum([
    'summary',
    'list_transactions',
    'add_transaction',
    'goals',
    'add_goal_contribution',
    'alerts',
  ]),
  month: z.string().regex(MONTH_RE, 'Use o formato YYYY-MM.').optional(),
  type: z.enum(['income', 'expense']).optional(),
  status: z.enum(['PAID', 'PENDING', 'RECEIVED', 'LATE']).optional(),
  category: z.string().trim().min(1).optional(),
  account: z.string().trim().min(1).optional(),
  query: z.string().optional(),
  limit: z.number().int().min(1).max(200).optional(),
  description: z.string().trim().min(2, 'Descrição precisa ter ao menos 2 caracteres.').optional(),
  amount: z.union([z.number().positive('Informe um valor maior que zero.'), z.string().min(1)]).optional(),
  date: z.string().min(1).optional(),
  frequency: z.enum(['single', 'installment', 'recurring']).optional(),
  installments: z.number().int().min(1).max(120).optional(),
  goal: z.string().trim().min(1).optional(),
});

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function monthDate(month: string): Date {
  return new Date(`${month}-01T12:00:00.000Z`);
}

function previousMonth(month: string): string {
  const [year, m] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, m - 2, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function parseInputDate(raw: string | undefined): Date {
  if (!raw) return new Date();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return new Date(`${raw}T12:00:00.000Z`);
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) throw new Error('Data inválida. Use YYYY-MM-DD ou ISO.');
  return parsed;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

type UserData = {
  accounts: Account[];
  categories: Category[];
  budgets: Budget[];
  goals: Goal[];
  transactions: Transaction[];
};

async function loadUserData(userId: string): Promise<UserData> {
  const db = getAdminDb();
  const base = `users/${userId}`;
  const [accountsSnap, categoriesSnap, budgetsSnap, goalsSnap, transactionsSnap] = await Promise.all([
    db.collection(`${base}/accounts`).get(),
    db.collection(`${base}/categories`).get(),
    db.collection(`${base}/budgets`).get(),
    db.collection(`${base}/goals`).get(),
    db.collection(`${base}/transactions`).limit(5000).get(),
  ]);
  const map = <T,>(snap: FirebaseFirestore.QuerySnapshot): T[] =>
    snap.docs.map((doc) => ({ id: doc.id, ...(doc.data() as Omit<T, 'id'>) }) as T);
  return {
    accounts: map<Account>(accountsSnap),
    categories: map<Category>(categoriesSnap),
    budgets: map<Budget>(budgetsSnap),
    goals: map<Goal>(goalsSnap),
    transactions: map<Transaction>(transactionsSnap),
  };
}

function findByNameOrId<T extends { id: string; name: string }>(items: T[], value: string): T | undefined {
  const needle = normalizeText(value);
  return (
    items.find((item) => item.id === value) ??
    items.find((item) => normalizeText(item.name) === needle) ??
    items.find((item) => normalizeText(item.name).includes(needle))
  );
}

function enrich(
  transaction: Transaction,
  categories: Category[],
  accounts: Account[],
): Transaction & { categoryName: string; accountName: string } {
  return {
    ...transaction,
    categoryName: categories.find((c) => c.id === transaction.categoryId)?.name || 'Sem categoria',
    accountName: accounts.find((a) => a.id === transaction.accountId)?.name || 'Conta desconhecida',
  };
}

function monthTotals(transactions: Transaction[], month: string) {
  const rows = transactions.filter((t) => belongsToMonth(t.date, monthDate(month)));
  const income = rows.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.value, 0);
  const expenses = rows.filter((t) => t.type === 'expense').reduce((sum, t) => sum + Math.abs(t.value), 0);
  return { rows, income: round2(income), expenses: round2(expenses), net: round2(income - expenses) };
}

function savingsGoal(goals: Goal[]): Goal | undefined {
  return (
    goals.find((g) => /economia|reserva/i.test(g.name)) ??
    goals.sort((a, b) => a.targetAmount - b.targetAmount)[0]
  );
}

function buildSummary(data: UserData, month: string) {
  const { rows, income, expenses, net } = monthTotals(data.transactions, month);
  const prev = monthTotals(data.transactions, previousMonth(month));
  const byCategory = new Map<string, number>();
  for (const row of rows.filter((t) => t.type === 'expense')) {
    const name = data.categories.find((c) => c.id === row.categoryId)?.name || 'Sem categoria';
    byCategory.set(name, round2((byCategory.get(name) || 0) + Math.abs(row.value)));
  }
  const categorySpending = [...byCategory.entries()]
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
  const pendingExpenses = round2(sumMonthlyPendingExpenses(rows));
  const monthBudgets = data.budgets.filter((b) => b.month === month);
  const totalBudget = monthBudgets.filter((b) => !b.categoryId).reduce((sum, b) => sum + b.limit, 0) || undefined;
  const insights = buildInsights({
    income,
    expenses,
    previousNet: prev.net,
    categorySpending,
    pendingExpenses,
    budget: totalBudget,
    spent: expenses,
  });
  const forecast = buildCashFlowForecast(data.accounts, data.transactions, new Date(), 90);
  const invoices = buildCardInvoices(data.accounts, data.transactions)
    .filter((invoice) => invoice.remaining > 0)
    .slice(0, 5)
    .map((invoice) => ({
      id: invoice.id,
      account: invoice.account.name,
      month: invoice.month,
      dueDate: invoice.dueDate,
      total: invoice.total,
      paid: invoice.paid,
      remaining: invoice.remaining,
      state: invoice.state,
    }));
  return {
    month,
    income,
    expenses,
    net,
    pendingExpenses,
    pendingIncome: round2(
      rows
        .filter((t) => t.type === 'income' && (t.status === 'PENDING' || t.status === 'LATE'))
        .reduce((sum, t) => sum + t.value, 0),
    ),
    byCategory: categorySpending,
    accounts: data.accounts.map((account) => ({
      id: account.id,
      name: account.name,
      type: account.type,
      balance: accountBalance(account, data.transactions),
      limit: account.limit ?? null,
    })),
    budgets: monthBudgets.map((budget) => {
      const progress = budgetProgress(budget, data.transactions);
      return {
        id: budget.id,
        month: budget.month,
        limit: budget.limit,
        category: budget.categoryId
          ? data.categories.find((c) => c.id === budget.categoryId)?.name || budget.categoryId
          : 'Geral',
        spent: progress.spent,
        remaining: progress.remaining,
        percent: progress.percent,
      };
    }),
    goals: data.goals.map((goal) => ({ ...goal, ...getGoalProgress(goal) })),
    insights,
    forecast: {
      startingBalance: forecast.startingBalance,
      endingBalance: forecast.endingBalance,
      lowestBalance: forecast.lowestBalance,
      lowestDate: forecast.lowestDate,
      totalInflows: forecast.totalInflows,
      totalOutflows: forecast.totalOutflows,
      horizonDays: 90,
      nextDays: forecast.points.slice(0, 14),
    },
    upcomingInvoices: invoices,
    transactionsCount: rows.length,
  };
}

function buildAlerts(data: UserData, month: string) {
  const reminders = buildReminders(
    data.accounts,
    data.transactions,
    data.budgets,
    data.categories,
    defaultReminderSettings,
  );
  const { expenses } = monthTotals(data.transactions, month);
  const alerts: Array<{ level: 'info' | 'warning' | 'success'; title: string; detail: string }> = [];
  for (const budget of data.budgets.filter((b) => b.month === month)) {
    const progress = budgetProgress(budget, data.transactions);
    const name = budget.categoryId
      ? data.categories.find((c) => c.id === budget.categoryId)?.name || 'Categoria'
      : 'Orçamento mensal';
    if (progress.percent >= 100) {
      alerts.push({
        level: 'warning',
        title: `${name} estourado`,
        detail: `Gasto R$ ${progress.spent.toFixed(2)} de R$ ${budget.limit.toFixed(2)} (${progress.percent.toFixed(0)}%).`,
      });
    } else if (progress.percent >= 80) {
      alerts.push({
        level: 'warning',
        title: `${name} próximo do limite`,
        detail: `Gasto R$ ${progress.spent.toFixed(2)} de R$ ${budget.limit.toFixed(2)} (${progress.percent.toFixed(0)}%).`,
      });
    }
  }
  const goal = savingsGoal(data.goals);
  if (month >= SAVINGS_ACTIVE_FROM) {
    alerts.push({
      level: 'info',
      title: 'Meta de economia de R$ 200/mês',
      detail: goal
        ? `Meta "${goal.name}": R$ ${goal.currentAmount.toFixed(2)} de R$ ${goal.targetAmount.toFixed(2)} (${getGoalProgress(goal).progress.toFixed(0)}%). Aporte de R$ ${SAVINGS_MONTHLY_TARGET.toFixed(2)} deste mês precisa ser confirmado com add_goal_contribution.`
        : `Nenhuma meta de economia encontrada. Aporte mensal de R$ ${SAVINGS_MONTHLY_TARGET.toFixed(2)} a partir de jan/2027.`,
    });
  }
  return {
    month,
    expenses,
    reminders,
    budgetAlerts: alerts,
    urgent: reminders.filter((r) => r.urgent),
  };
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    engine: 'fluxopro-muse-v1',
    message: 'Use POST com o header x-muse-api-key e { "action": "summary" | "list_transactions" | "add_transaction" | "goals" | "add_goal_contribution" | "alerts" }.',
    actions: ['summary', 'list_transactions', 'add_transaction', 'goals', 'add_goal_contribution', 'alerts'],
  });
}

export async function POST(request: Request) {
  try {
    // 1) Chave secreta — sem ela, nada é lido nem escrito.
    if (!getMuseConfig().apiKey) {
      return NextResponse.json(
        { ok: false, error: 'Integração Muse não configurada: falta MUSE_API_KEY.' },
        { status: 503 },
      );
    }
    if (!isValidMuseApiKey(request.headers.get('x-muse-api-key'))) {
      return NextResponse.json({ ok: false, error: 'Chave inválida.' }, { status: 401 });
    }
    const userId = getMuseUserId();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: false, error: 'Envie um JSON válido.' }, { status: 400 });
    }
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: 'Parâmetros inválidos.', details: parsed.error.issues.map((i) => i.message) },
        { status: 400 },
      );
    }
    const input = parsed.data;
    const month = input.month || currentMonth();
    const db = getAdminDb();
    const data = await loadUserData(userId);

    if (input.action === 'summary') {
      return NextResponse.json({ ok: true, engine: 'fluxopro-muse-v1', ...buildSummary(data, month) });
    }

    if (input.action === 'alerts') {
      return NextResponse.json({ ok: true, engine: 'fluxopro-muse-v1', ...buildAlerts(data, month) });
    }

    if (input.action === 'goals') {
      return NextResponse.json({
        ok: true,
        engine: 'fluxopro-muse-v1',
        month,
        monthlySavingsTarget: SAVINGS_MONTHLY_TARGET,
        savingsActiveFrom: SAVINGS_ACTIVE_FROM,
        goals: data.goals.map((goal) => ({ ...goal, ...getGoalProgress(goal) })),
      });
    }

    if (input.action === 'list_transactions') {
      const filtered = filterTransactions(data.transactions, data.categories, data.accounts, {
        ...EMPTY_FILTERS,
        query: input.query || '',
        type: input.type || 'all',
        status: input.status || 'all',
        categoryId: input.category
          ? findByNameOrId(data.categories, input.category)?.id || 'all'
          : 'all',
        accountId: input.account ? findByNameOrId(data.accounts, input.account)?.id || 'all' : 'all',
        allPeriods: !input.month,
      }).filter((t) => (input.month ? belongsToMonth(t.date, monthDate(input.month)) : true));
      const limit = input.limit || 50;
      return NextResponse.json({
        ok: true,
        engine: 'fluxopro-muse-v1',
        month: input.month || null,
        total: filtered.length,
        transactions: filtered.slice(0, limit),
      });
    }

    if (input.action === 'add_goal_contribution') {
      if (!input.goal || input.amount === undefined) {
        return NextResponse.json(
          { ok: false, error: 'Informe goal (nome ou id da meta) e amount.' },
          { status: 400 },
        );
      }
      const amount = typeof input.amount === 'string' ? parseMoney(input.amount) : input.amount;
      if (amount === null || amount <= 0) {
        return NextResponse.json({ ok: false, error: 'Informe um valor maior que zero.' }, { status: 400 });
      }
      const goal = findByNameOrId(data.goals, input.goal);
      if (!goal) {
        return NextResponse.json(
          {
            ok: false,
            error: `Meta "${input.goal}" não encontrada.`,
            availableGoals: data.goals.map((g) => g.name),
          },
          { status: 404 },
        );
      }
      // Validação antecipada com os dados já carregados: erro do usuário
      // (aporte acima do restante) volta 400, não 500.
      try {
        contributionTotal(goal.currentAmount, goal.targetAmount, amount);
      } catch (error) {
        return NextResponse.json(
          { ok: false, error: error instanceof Error ? error.message : 'Valor do aporte inválido.' },
          { status: 400 },
        );
      }
      const ref = db.doc(`users/${userId}/goals/${goal.id}`);
      const nextAmount = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) throw new Error('Meta não encontrada.');
        const current = snap.data() as Goal;
        const total = contributionTotal(current.currentAmount, current.targetAmount, amount);
        tx.update(ref, { currentAmount: total });
        return total;
      });
      return NextResponse.json({
        ok: true,
        engine: 'fluxopro-muse-v1',
        goal: { ...goal, currentAmount: nextAmount, ...getGoalProgress({ ...goal, currentAmount: nextAmount }) },
        contributed: amount,
      });
    }

    // add_transaction
    if (!input.description || input.amount === undefined || !input.type) {
      return NextResponse.json(
        { ok: false, error: 'Informe description, amount e type (income ou expense).' },
        { status: 400 },
      );
    }
    const amount = typeof input.amount === 'string' ? parseMoney(input.amount) : input.amount;
    if (amount === null || amount <= 0) {
      return NextResponse.json({ ok: false, error: 'Informe um valor maior que zero.' }, { status: 400 });
    }
    const category = input.category
      ? findByNameOrId(data.categories.filter((c) => c.type === input.type), input.category)
      : data.categories.find((c) => c.type === input.type);
    if (!category) {
      return NextResponse.json(
        {
          ok: false,
          error: input.category
            ? `Categoria "${input.category}" não encontrada para ${input.type === 'income' ? 'receita' : 'despesa'}.`
            : `Nenhuma categoria de ${input.type === 'income' ? 'receita' : 'despesa'} cadastrada.`,
          availableCategories: data.categories.filter((c) => c.type === input.type).map((c) => c.name),
        },
        { status: 404 },
      );
    }
    const account = input.account
      ? findByNameOrId(data.accounts, input.account)
      : data.accounts.find((a) => a.type === 'ContaCorrente') ?? data.accounts[0];
    if (!account) {
      return NextResponse.json({ ok: false, error: 'Nenhuma conta cadastrada.' }, { status: 404 });
    }
    if (account.type === 'CartaoCredito' && input.type !== 'expense') {
      return NextResponse.json(
        { ok: false, error: 'Cartões recebem somente compras (despesas). Use uma conta bancária para receitas.' },
        { status: 400 },
      );
    }
    let date: Date;
    try {
      date = parseInputDate(input.date);
    } catch {
      return NextResponse.json(
        { ok: false, error: 'Data inválida. Use YYYY-MM-DD ou ISO.' },
        { status: 400 },
      );
    }
    const formValues: TransactionFormValues = transactionFormSchema.parse({
      description: input.description,
      value: String(amount),
      date,
      accountId: account.id,
      categoryId: category.id,
      type: input.type,
      status:
        input.status ||
        (account.type === 'CartaoCredito' ? 'PENDING' : input.type === 'income' ? 'RECEIVED' : 'PAID'),
      frequency: input.frequency || 'single',
      installments: String(input.installments || 1),
      updateScope: 'current',
    });
    const transactionsCol = db.collection(`users/${userId}/transactions`);
    let replacements: Transaction[];
    try {
      replacements = buildTransactions(formValues, userId, () => transactionsCol.doc().id).map((row) =>
        prepareCardTransaction(row, account, date.toISOString()),
      );
    } catch (error) {
      return NextResponse.json(
        { ok: false, error: error instanceof Error ? error.message : 'Não foi possível criar o lançamento.' },
        { status: 400 },
      );
    }
    if (replacements.length > 450) {
      return NextResponse.json({ ok: false, error: 'Grupo grande demais para uma única gravação.' }, { status: 400 });
    }
    const batch = db.batch();
    for (const row of replacements) batch.set(transactionsCol.doc(row.id), row);
    await batch.commit();
    return NextResponse.json({
      ok: true,
      engine: 'fluxopro-muse-v1',
      created: replacements.length,
      groupId: replacements[0]?.groupId || null,
      total: round2(replacements.reduce((sum, row) => sum + Math.abs(row.value), 0)),
      transactions: replacements.map((row) => enrich(row, data.categories, data.accounts)),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, error: 'Parâmetros inválidos.', details: error.issues.map((i) => i.message) },
        { status: 400 },
      );
    }
    console.error('Erro na rota /api/muse:', error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : 'Não foi possível concluir a operação.' },
      { status: 500 },
    );
  }
}
