import type { Account, Budget, Category, Goal, Transaction } from '@/lib/definitions';

/**
 * Motor de inteligência comercial do FluxoPro.
 *
 * Puro e determinístico: não acessa Firebase, rede nem relógio global quando
 * `now` é informado. Todas as entradas são saneadas para que dados vazios,
 * datas inválidas e números não finitos produzam um diagnóstico seguro.
 */

export type CommercialInput = {
  accounts?: Account[] | null;
  categories?: Category[] | null;
  budgets?: Budget[] | null;
  goals?: Goal[] | null;
  transactions?: Transaction[] | null;
  now?: Date;
};

export type ScoreFactor = {
  key: string;
  label: string;
  score: number;
  max: number;
  status: 'excelente' | 'bom' | 'atenção' | 'crítico' | 'sem dados';
  detail: string;
};

export type Recurrence = {
  description: string;
  categoryName: string;
  amount: number;
  occurrences: number;
  distinctMonths: number;
  monthlyCost: number;
  annualCost: number;
  lastDate: string;
  nextExpectedDate: string;
  confidence: number;
  kind: 'assinatura provável' | 'recorrência' | 'parcela';
};

export type SpendingAnomaly = {
  description: string;
  categoryName: string;
  amount: number;
  typicalAmount: number;
  excess: number;
  ratio: number;
  date: string;
  severity: 'alta' | 'média';
};

export type CategoryDrift = {
  categoryId: string;
  categoryName: string;
  current: number;
  historicalAverage: number;
  changeAmount: number;
  changePercent: number;
  status: 'subiu' | 'caiu' | 'estável';
};

export type ScenarioPoint = { month: number; label: string; balance: number };
export type Scenario = {
  key: 'conservador' | 'base' | 'otimista';
  label: string;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNet: number;
  endingBalance: number;
  lowestBalance: number;
  points: ScenarioPoint[];
};

export type NextAction = {
  priority: number;
  title: string;
  detail: string;
  impactAmount: number | null;
  href: string;
};

export type GoalAcceleration = {
  goalId: string;
  goalName: string;
  targetAmount: number;
  currentAmount: number;
  remaining: number;
  progressPercent: number;
  monthsToTargetDate: number | null;
  monthlyNeeded: number | null;
  suggestedMonthly: number;
  projectedMonthsAtSuggested: number | null;
} | null;

export type CommercialIntelligence = {
  hasData: boolean;
  score: number;
  scoreLabel: string;
  factors: ScoreFactor[];
  liquidBalance: number;
  avgMonthlyIncome: number;
  avgMonthlyExpenses: number;
  avgMonthlyNet: number;
  savingsRatePercent: number;
  currentMonthIncome: number;
  currentMonthExpenses: number;
  safeToSpend: number;
  safeToSpendPerDay: number;
  daysRemainingInMonth: number;
  runwayMonths: number;
  pendingExpenses: number;
  pendingIncome: number;
  lateAmount: number;
  futureCommitments: number;
  commitmentsNext30Days: number;
  cardDebt: number;
  cardLimit: number;
  cardUtilizationPercent: number;
  cardPressurePercent: number;
  cardPressureLevel: 'baixa' | 'moderada' | 'alta' | 'crítica' | 'sem cartão';
  budgetLimit: number;
  budgetSpent: number;
  budgetPercent: number | null;
  rule503020: {
    needsPercent: number;
    wantsPercent: number;
    savingsPercent: number;
    needsAmount: number;
    wantsAmount: number;
    savingsAmount: number;
    diagnosis: string;
  };
  recurrences: Recurrence[];
  subscriptionsMonthlyTotal: number;
  anomalies: SpendingAnomaly[];
  categoryDrift: CategoryDrift[];
  scenarios: Scenario[];
  goalAcceleration: GoalAcceleration;
  nextActions: NextAction[];
};

export type SimulationParams = {
  incomeChangePercent?: number;
  expenseCutPercent?: number;
  extraMonthlyContribution?: number;
};

export type CommercialSimulation = {
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyNet: number;
  extraMonthlyContribution: number;
  endingBalance12m: number;
  lowestBalance12m: number;
  totalExtraContributed: number;
  points: ScenarioPoint[];
  goal: {
    goalName: string;
    currentAmount: number;
    targetAmount: number;
    projected12m: number;
    projectedProgressPercent: number;
    monthsToGoal: number | null;
  } | null;
};

const finite = (value: unknown): number => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
};
const money = (value: number) => Math.round(finite(value) * 100) / 100;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, finite(value)));
const round1 = (value: number) => Math.round(finite(value) * 10) / 10;
const round2 = (value: number) => Math.round(finite(value) * 100) / 100;

function parseDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
function addMonths(date: Date, months: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + months, Math.min(date.getDate(), 28), 12);
}
function normalize(value: string): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}
function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
function average(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

type CleanTransaction = Transaction & { parsedDate: Date; amount: number };

function cleanTransactions(transactions?: Transaction[] | null): CleanTransaction[] {
  if (!Array.isArray(transactions)) return [];
  const result: CleanTransaction[] = [];
  for (const transaction of transactions) {
    if (!transaction || (transaction.type !== 'income' && transaction.type !== 'expense')) continue;
    const parsedDate = parseDate(transaction.date);
    const amount = Math.abs(finite(transaction.value));
    if (!parsedDate || amount <= 0) continue;
    result.push({ ...transaction, description: String(transaction.description || 'Sem descrição'), parsedDate, amount });
  }
  return result.sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime());
}

function categoryName(categories: Category[], categoryId: string): string {
  return categories.find((category) => category.id === categoryId)?.name || 'Sem categoria';
}

const SUBSCRIPTION_WORDS = [
  'assinatura', 'streaming', 'netflix', 'spotify', 'youtube', 'prime video', 'amazon prime',
  'disney', 'hbo', 'max', 'icloud', 'google one', 'academia', 'internet', 'celular',
  'plano de saude', 'software', 'antivirus', 'clube', 'mensalidade',
];
const NEED_WORDS = [
  'moradia', 'aluguel', 'condominio', 'alimentacao', 'mercado', 'saude', 'transporte',
  'energia', 'agua', 'internet', 'celular', 'educacao', 'escola', 'farmacia', 'combustivel',
  'conta', 'imposto', 'seguro', 'financiamento',
];

function buildScenarios(
  liquidBalance: number,
  avgIncome: number,
  avgExpenses: number,
  now: Date,
): Scenario[] {
  const definitions = [
    { key: 'conservador' as const, label: 'Conservador', incomeFactor: 0.92, expenseFactor: 1.08 },
    { key: 'base' as const, label: 'Base', incomeFactor: 1, expenseFactor: 1 },
    { key: 'otimista' as const, label: 'Otimista', incomeFactor: 1.08, expenseFactor: 0.94 },
  ];
  return definitions.map((definition) => {
    const monthlyIncome = money(avgIncome * definition.incomeFactor);
    const monthlyExpenses = money(avgExpenses * definition.expenseFactor);
    const monthlyNet = money(monthlyIncome - monthlyExpenses);
    const points: ScenarioPoint[] = Array.from({ length: 13 }, (_, month) => ({
      month,
      label: addMonths(now, month).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      balance: money(liquidBalance + monthlyNet * month),
    }));
    return {
      key: definition.key,
      label: definition.label,
      monthlyIncome,
      monthlyExpenses,
      monthlyNet,
      endingBalance: points[12].balance,
      lowestBalance: Math.min(...points.map((point) => point.balance)),
      points,
    };
  });
}

export function simulateCommercial(
  input: CommercialInput,
  params: SimulationParams = {},
): CommercialSimulation {
  const intelligence = buildCommercialIntelligence(input);
  const now = input.now && !Number.isNaN(input.now.getTime()) ? input.now : new Date();
  const incomeChange = clamp(params.incomeChangePercent ?? 0, -90, 300);
  const expenseCut = clamp(params.expenseCutPercent ?? 0, -50, 90);
  const extra = Math.max(0, money(params.extraMonthlyContribution ?? 0));
  const monthlyIncome = money(intelligence.avgMonthlyIncome * (1 + incomeChange / 100));
  const monthlyExpenses = money(intelligence.avgMonthlyExpenses * (1 - expenseCut / 100));
  const monthlyNet = money(monthlyIncome - monthlyExpenses - extra);
  const points: ScenarioPoint[] = Array.from({ length: 13 }, (_, month) => ({
    month,
    label: addMonths(now, month).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
    balance: money(intelligence.liquidBalance + monthlyNet * month),
  }));

  let goal: CommercialSimulation['goal'] = null;
  const acceleration = intelligence.goalAcceleration;
  if (acceleration) {
    // Aporte-base prudente: metade do excedente médio, sem contar o extra simulado.
    const baseContribution = Math.max(0, money((monthlyIncome - monthlyExpenses) * 0.5));
    const monthlyGoalContribution = baseContribution + extra;
    const projected12m = Math.min(
      acceleration.targetAmount,
      money(acceleration.currentAmount + monthlyGoalContribution * 12),
    );
    goal = {
      goalName: acceleration.goalName,
      currentAmount: acceleration.currentAmount,
      targetAmount: acceleration.targetAmount,
      projected12m,
      projectedProgressPercent: acceleration.targetAmount > 0
        ? round1((projected12m / acceleration.targetAmount) * 100)
        : 100,
      monthsToGoal: acceleration.remaining <= 0
        ? 0
        : monthlyGoalContribution > 0
          ? Math.ceil(acceleration.remaining / monthlyGoalContribution)
          : null,
    };
  }

  return {
    monthlyIncome,
    monthlyExpenses,
    monthlyNet,
    extraMonthlyContribution: extra,
    endingBalance12m: points[12].balance,
    lowestBalance12m: Math.min(...points.map((point) => point.balance)),
    totalExtraContributed: money(extra * 12),
    points,
    goal,
  };
}

export function buildCommercialIntelligence(input: CommercialInput): CommercialIntelligence {
  const now = input.now && !Number.isNaN(input.now.getTime()) ? input.now : new Date();
  const accounts = Array.isArray(input.accounts) ? input.accounts.filter(Boolean) : [];
  const categories = Array.isArray(input.categories) ? input.categories.filter(Boolean) : [];
  const budgets = Array.isArray(input.budgets) ? input.budgets.filter(Boolean) : [];
  const goals = Array.isArray(input.goals) ? input.goals.filter(Boolean) : [];
  const transactions = cleanTransactions(input.transactions);
  const hasData = transactions.length > 0 || accounts.length > 0;
  const currentKey = monthKey(now);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const daysRemainingInMonth = Math.max(1, endOfMonth.getDate() - now.getDate() + 1);

  const cardIds = new Set(accounts.filter((a) => a.type === 'CartaoCredito').map((a) => a.id));
  const liquidAccountIds = new Set(accounts.filter((a) => a.type !== 'CartaoCredito').map((a) => a.id));
  let liquidBalance = accounts
    .filter((a) => a.type !== 'CartaoCredito')
    .reduce((sum, a) => sum + finite(a.initialBalance), 0);
  for (const transaction of transactions) {
    if (transaction.status !== 'PAID' && transaction.status !== 'RECEIVED') continue;
    const effectiveDate = parseDate(transaction.paidAt) || transaction.parsedDate;
    if (effectiveDate > now) continue;
    const accountId = transaction.paidFromAccountId || transaction.accountId;
    if (!liquidAccountIds.has(accountId)) continue;
    liquidBalance += transaction.type === 'income' ? transaction.amount : -transaction.amount;
  }
  liquidBalance = money(liquidBalance);

  // Médias dos últimos 6 meses civis (inclui o atual), só meses com movimento
  // de cada tipo, para um mês recém-começado não derrubar a média.
  const windowKeys = Array.from({ length: 6 }, (_, i) => monthKey(addMonths(now, i - 5)));
  const incomeByMonth = new Map<string, number>();
  const expenseByMonth = new Map<string, number>();
  for (const transaction of transactions) {
    const key = monthKey(transaction.parsedDate);
    if (!windowKeys.includes(key)) continue;
    const map = transaction.type === 'income' ? incomeByMonth : expenseByMonth;
    map.set(key, (map.get(key) || 0) + transaction.amount);
  }
  const avgMonthlyIncome = money(average([...incomeByMonth.values()].filter((v) => v > 0)));
  const avgMonthlyExpenses = money(average([...expenseByMonth.values()].filter((v) => v > 0)));
  const avgMonthlyNet = money(avgMonthlyIncome - avgMonthlyExpenses);
  const savingsRatePercent = avgMonthlyIncome > 0 ? round1((avgMonthlyNet / avgMonthlyIncome) * 100) : 0;

  const currentTransactions = transactions.filter((t) => monthKey(t.parsedDate) === currentKey);
  const currentMonthIncome = money(currentTransactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0));
  const currentMonthExpenses = money(currentTransactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0));

  const openExpenses = transactions.filter(
    (t) => t.type === 'expense' && (t.status === 'PENDING' || t.status === 'LATE'),
  );
  const pendingExpenses = money(openExpenses.reduce((s, t) => s + t.amount, 0));
  const pendingIncome = money(
    transactions
      .filter((t) => t.type === 'income' && (t.status === 'PENDING' || t.status === 'LATE'))
      .reduce((s, t) => s + t.amount, 0),
  );
  const lateAmount = money(openExpenses.filter((t) => t.status === 'LATE').reduce((s, t) => s + t.amount, 0));
  const futureCommitments = money(
    openExpenses.filter((t) => t.parsedDate >= startOfMonth).reduce((s, t) => s + t.amount, 0),
  );
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const commitmentsNext30Days = money(
    openExpenses.filter((t) => t.parsedDate <= in30Days).reduce((s, t) => s + t.amount, 0),
  );

  const cardDebt = money(openExpenses.filter((t) => cardIds.has(t.accountId)).reduce((s, t) => s + t.amount, 0));
  const cardLimit = money(
    accounts.filter((a) => a.type === 'CartaoCredito').reduce((s, a) => s + Math.max(0, finite(a.limit)), 0),
  );
  const cardUtilizationPercent = cardLimit > 0 ? round1((cardDebt / cardLimit) * 100) : 0;
  const cardPressurePercent = avgMonthlyIncome > 0 ? round1((cardDebt / avgMonthlyIncome) * 100) : cardDebt > 0 ? 100 : 0;
  const cardPressureLevel: CommercialIntelligence['cardPressureLevel'] =
    cardIds.size === 0
      ? 'sem cartão'
      : cardUtilizationPercent >= 90 || cardPressurePercent >= 60
        ? 'crítica'
        : cardUtilizationPercent >= 70 || cardPressurePercent >= 35
          ? 'alta'
          : cardUtilizationPercent >= 40 || cardPressurePercent >= 20
            ? 'moderada'
            : 'baixa';

  const expectedIncome = avgMonthlyIncome > 0 ? avgMonthlyIncome : currentMonthIncome;
  const safetyBuffer = money(Math.max(0, avgMonthlyExpenses * 0.1));
  const safeToSpend = money(
    Math.max(0, Math.min(Math.max(0, liquidBalance), expectedIncome - currentMonthExpenses - safetyBuffer)),
  );
  const safeToSpendPerDay = money(safeToSpend / daysRemainingInMonth);
  const runwayMonths = avgMonthlyExpenses > 0
    ? round2(Math.max(0, liquidBalance) / avgMonthlyExpenses)
    : liquidBalance > 0
      ? 36
      : 0;

  const currentBudget = budgets.find((b) => b.month === currentKey && !b.categoryId);
  const budgetLimit = currentBudget ? Math.max(0, finite(currentBudget.limit)) : 0;
  const budgetSpent = currentMonthExpenses;
  const budgetPercent = budgetLimit > 0 ? round1((budgetSpent / budgetLimit) * 100) : null;

  // Regra 50/30/20 adaptada: média dos últimos 3 meses por categoria.
  const last3Keys = windowKeys.slice(-3);
  const categoryTotals = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type !== 'expense' || !last3Keys.includes(monthKey(transaction.parsedDate))) continue;
    categoryTotals.set(transaction.categoryId, (categoryTotals.get(transaction.categoryId) || 0) + transaction.amount);
  }
  let needsAmount = 0;
  let wantsAmount = 0;
  for (const [categoryId, total] of categoryTotals) {
    const name = normalize(categoryName(categories, categoryId));
    if (NEED_WORDS.some((word) => name.includes(word))) needsAmount += total / 3;
    else wantsAmount += total / 3;
  }
  needsAmount = money(needsAmount);
  wantsAmount = money(wantsAmount);
  const savingsAmount = money(Math.max(0, avgMonthlyNet));
  const ruleBase = avgMonthlyIncome > 0 ? avgMonthlyIncome : needsAmount + wantsAmount + savingsAmount;
  const needsPercent = ruleBase > 0 ? round1((needsAmount / ruleBase) * 100) : 0;
  const wantsPercent = ruleBase > 0 ? round1((wantsAmount / ruleBase) * 100) : 0;
  const savingsPercent = ruleBase > 0 ? round1((savingsAmount / ruleBase) * 100) : 0;
  const ruleDiagnosis = !hasData || ruleBase <= 0
    ? 'Cadastre receitas e despesas para ver o equilíbrio 50/30/20.'
    : needsPercent > 60
      ? 'Os essenciais estão acima do ideal: renegociar moradia, contas e alimentação libera o maior fôlego.'
      : wantsPercent > 40
        ? 'Os desejos estão pesando: assinaturas e lazer são o corte mais rápido sem perder qualidade de vida.'
        : savingsPercent >= 20
          ? 'Equilíbrio saudável: você já guarda na faixa recomendada da regra 50/30/20.'
          : 'Quase lá: direcionar parte dos desejos para a reserva aproxima você dos 20% de poupança.';

  // Recorrências: mesma descrição normalizada + mesmo valor em meses distintos.
  const recurrenceGroups = new Map<string, CleanTransaction[]>();
  for (const transaction of transactions) {
    if (transaction.type !== 'expense') continue;
    const key = `${normalize(transaction.description)}|${transaction.amount.toFixed(2)}`;
    const group = recurrenceGroups.get(key) || [];
    group.push(transaction);
    recurrenceGroups.set(key, group);
  }
  const recurrences: Recurrence[] = [];
  for (const group of recurrenceGroups.values()) {
    const distinctMonths = new Set(group.map((t) => monthKey(t.parsedDate))).size;
    const isInstallment = group.some((t) => t.installments && t.installments.total > 1);
    if (distinctMonths < 3 && !(isInstallment && group.length >= 2)) continue;
    const sorted = [...group].sort((a, b) => a.parsedDate.getTime() - b.parsedDate.getTime());
    const last = sorted[sorted.length - 1];
    const description = last.description;
    const isSubscription = SUBSCRIPTION_WORDS.some((word) => normalize(description).includes(word));
    recurrences.push({
      description,
      categoryName: categoryName(categories, last.categoryId),
      amount: money(last.amount),
      occurrences: group.length,
      distinctMonths,
      monthlyCost: money(last.amount),
      annualCost: money(last.amount * 12),
      lastDate: last.parsedDate.toISOString(),
      nextExpectedDate: addMonths(last.parsedDate, 1).toISOString(),
      confidence: clamp(55 + distinctMonths * 10 + (isSubscription ? 10 : 0), 0, 98),
      kind: isInstallment ? 'parcela' : isSubscription ? 'assinatura provável' : 'recorrência',
    });
  }
  recurrences.sort((a, b) => b.monthlyCost - a.monthlyCost);
  const subscriptionsMonthlyTotal = money(
    recurrences.filter((r) => r.kind !== 'parcela').reduce((s, r) => s + r.monthlyCost, 0),
  );

  // Anomalias: gasto do mês muito acima do típico da mesma descrição.
  const anomalies: SpendingAnomaly[] = [];
  const historyByDescription = new Map<string, number[]>();
  for (const transaction of transactions) {
    if (transaction.type !== 'expense' || monthKey(transaction.parsedDate) >= currentKey) continue;
    const key = normalize(transaction.description);
    const values = historyByDescription.get(key) || [];
    values.push(transaction.amount);
    historyByDescription.set(key, values);
  }
  const currentByDescription = new Map<string, CleanTransaction[]>();
  for (const transaction of currentTransactions) {
    if (transaction.type !== 'expense') continue;
    const key = normalize(transaction.description);
    const group = currentByDescription.get(key) || [];
    group.push(transaction);
    currentByDescription.set(key, group);
  }
  for (const [key, group] of currentByDescription) {
    const history = historyByDescription.get(key) || [];
    if (history.length < 2) continue;
    const typical = median(history);
    const amount = group.reduce((s, t) => s + t.amount, 0);
    if (typical <= 0 || amount < typical * 1.8 || amount - typical < 200) continue;
    const last = [...group].sort((a, b) => b.parsedDate.getTime() - a.parsedDate.getTime())[0];
    anomalies.push({
      description: last.description,
      categoryName: categoryName(categories, last.categoryId),
      amount: money(amount),
      typicalAmount: money(typical),
      excess: money(amount - typical),
      ratio: round2(amount / typical),
      date: last.parsedDate.toISOString(),
      severity: amount >= typical * 2.5 ? 'alta' : 'média',
    });
  }
  anomalies.sort((a, b) => b.excess - a.excess);

  // Drift de categorias: mês atual vs média dos meses anteriores da janela.
  const priorKeys = windowKeys.slice(0, -1);
  const categoryDrift: CategoryDrift[] = [];
  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const categoryIds = new Set<string>([
    ...expenseCategories.map((c) => c.id),
    ...transactions.filter((t) => t.type === 'expense').map((t) => t.categoryId),
  ]);
  for (const categoryId of categoryIds) {
    const current = currentTransactions
      .filter((t) => t.type === 'expense' && t.categoryId === categoryId)
      .reduce((s, t) => s + t.amount, 0);
    const priorTotals = priorKeys.map((key) =>
      transactions
        .filter((t) => t.type === 'expense' && t.categoryId === categoryId && monthKey(t.parsedDate) === key)
        .reduce((s, t) => s + t.amount, 0),
    );
    const monthsWithData = priorTotals.filter((v) => v > 0);
    if (!monthsWithData.length || current <= 0) continue;
    const historicalAverage = average(monthsWithData);
    if (historicalAverage <= 0) continue;
    const changeAmount = current - historicalAverage;
    const changePercent = (changeAmount / historicalAverage) * 100;
    if (Math.abs(changePercent) < 20 || Math.abs(changeAmount) < 100) continue;
    categoryDrift.push({
      categoryId,
      categoryName: categoryName(categories, categoryId),
      current: money(current),
      historicalAverage: money(historicalAverage),
      changeAmount: money(changeAmount),
      changePercent: round1(changePercent),
      status: changePercent >= 20 ? 'subiu' : changePercent <= -20 ? 'caiu' : 'estável',
    });
  }
  categoryDrift.sort((a, b) => Math.abs(b.changeAmount) - Math.abs(a.changeAmount));

  // Meta principal: incompleta com prazo mais próximo, senão maior progresso.
  const validGoals = goals
    .map((goal) => ({
      ...goal,
      targetAmount: Math.max(0, finite(goal.targetAmount)),
      currentAmount: Math.max(0, finite(goal.currentAmount)),
    }))
    .filter((goal) => goal.targetAmount > 0);
  const incompleteGoals = validGoals.filter((g) => g.currentAmount < g.targetAmount);
  const mainGoal = [...(incompleteGoals.length ? incompleteGoals : validGoals)].sort((a, b) => {
    const aDate = parseDate(a.targetDate)?.getTime() ?? Number.POSITIVE_INFINITY;
    const bDate = parseDate(b.targetDate)?.getTime() ?? Number.POSITIVE_INFINITY;
    if (aDate !== bDate) return aDate - bDate;
    return b.currentAmount / b.targetAmount - a.currentAmount / a.targetAmount;
  })[0];
  let goalAcceleration: GoalAcceleration = null;
  if (mainGoal) {
    const remaining = money(Math.max(0, mainGoal.targetAmount - mainGoal.currentAmount));
    const targetDate = parseDate(mainGoal.targetDate);
    const monthsToTargetDate = targetDate
      ? Math.max(1, Math.ceil((targetDate.getTime() - now.getTime()) / (30.44 * 24 * 60 * 60 * 1000)))
      : null;
    const monthlyNeeded = monthsToTargetDate ? money(remaining / monthsToTargetDate) : null;
    const suggestedMonthly = money(
      Math.max(monthlyNeeded || 0, avgMonthlyIncome * 0.1, Math.max(0, avgMonthlyNet) * 0.5),
    );
    goalAcceleration = {
      goalId: mainGoal.id,
      goalName: mainGoal.name || 'Meta',
      targetAmount: money(mainGoal.targetAmount),
      currentAmount: money(mainGoal.currentAmount),
      remaining,
      progressPercent: round1(clamp((mainGoal.currentAmount / mainGoal.targetAmount) * 100, 0, 100)),
      monthsToTargetDate,
      monthlyNeeded,
      suggestedMonthly,
      projectedMonthsAtSuggested: remaining <= 0 ? 0 : suggestedMonthly > 0 ? Math.ceil(remaining / suggestedMonthly) : null,
    };
  }

  // Score explicável (0-100).
  const factorStatus = (ratio: number): ScoreFactor['status'] =>
    !hasData ? 'sem dados' : ratio >= 0.85 ? 'excelente' : ratio >= 0.6 ? 'bom' : ratio >= 0.35 ? 'atenção' : 'crítico';
  const savingsRatio = clamp(savingsRatePercent / 25, 0, 1);
  const runwayRatio = clamp(runwayMonths / 6, 0, 1);
  const cardRatio = cardIds.size === 0 ? 1 : clamp(1 - Math.max(cardUtilizationPercent, cardPressurePercent) / 100, 0, 1);
  const budgetRatio = budgetPercent === null ? 0.6 : clamp(1.15 - budgetPercent / 100, 0, 1);
  const disciplineRatio = lateAmount > 0 ? clamp(1 - lateAmount / Math.max(1, avgMonthlyIncome), 0, 0.4) : 1;
  const goalRatio = goalAcceleration ? clamp(goalAcceleration.progressPercent / 100, 0, 1) : 0.4;
  const factors: ScoreFactor[] = [
    {
      key: 'poupanca', label: 'Capacidade de poupar', max: 25,
      score: hasData ? Math.round(25 * savingsRatio) : 0, status: factorStatus(savingsRatio),
      detail: hasData ? `Você guarda em média ${savingsRatePercent}% da renda.` : 'Sem movimentações para medir.',
    },
    {
      key: 'folego', label: 'Fôlego de caixa', max: 20,
      score: hasData ? Math.round(20 * runwayRatio) : 0, status: factorStatus(runwayRatio),
      detail: hasData ? `Seu saldo cobre ${runwayMonths} meses de despesas médias.` : 'Sem saldo ou despesas para medir.',
    },
    {
      key: 'cartao', label: 'Pressão de cartão', max: 20,
      score: hasData ? Math.round(20 * cardRatio) : 0, status: factorStatus(cardRatio),
      detail: cardIds.size === 0
        ? 'Nenhum cartão cadastrado.'
        : `Faturas em aberto equivalem a ${cardPressurePercent}% da renda média.`,
    },
    {
      key: 'orcamento', label: 'Aderência ao orçamento', max: 15,
      score: hasData ? Math.round(15 * budgetRatio) : 0, status: factorStatus(budgetRatio),
      detail: budgetPercent === null
        ? 'Nenhum orçamento geral definido para este mês.'
        : `Você usou ${budgetPercent}% do orçamento do mês.`,
    },
    {
      key: 'disciplina', label: 'Pagamentos em dia', max: 10,
      score: hasData ? Math.round(10 * disciplineRatio) : 0, status: factorStatus(disciplineRatio),
      detail: lateAmount > 0 ? 'Há valores vencidos em aberto.' : 'Nenhum valor vencido em aberto.',
    },
    {
      key: 'metas', label: 'Progresso em metas', max: 10,
      score: hasData ? Math.round(10 * goalRatio) : 0, status: factorStatus(goalRatio),
      detail: goalAcceleration
        ? `${goalAcceleration.goalName} está em ${goalAcceleration.progressPercent}% do alvo.`
        : 'Nenhuma meta cadastrada.',
    },
  ];
  const score = hasData ? clamp(factors.reduce((s, f) => s + f.score, 0), 0, 100) : 0;
  const scoreLabel = !hasData
    ? 'Sem dados ainda'
    : score >= 85
      ? 'Excelente'
      : score >= 70
        ? 'Saudável'
        : score >= 50
          ? 'Em construção'
          : score >= 30
            ? 'Atenção'
            : 'Crítico';

  const nextActions: NextAction[] = [];
  if (!hasData) {
    nextActions.push({
      priority: 1,
      title: 'Comece importando ou lançando suas movimentações',
      detail: 'Com um mês de receitas e despesas, o FluxoPro calcula score, fôlego e valor seguro para gastar.',
      impactAmount: null,
      href: '/connections',
    });
  }
  if (lateAmount > 0) {
    nextActions.push({
      priority: 1,
      title: 'Quite os valores vencidos',
      detail: 'Vencidos geram juros e derrubam seu score. Priorize o maior valor primeiro.',
      impactAmount: lateAmount,
      href: '/reminders',
    });
  }
  if (cardPressureLevel === 'alta' || cardPressureLevel === 'crítica') {
    nextActions.push({
      priority: 2,
      title: 'Reduza a pressão do cartão',
      detail: `As faturas em aberto consomem ${cardPressurePercent}% da sua renda média. Pause novas compras parceladas até baixar de 35%.`,
      impactAmount: cardDebt,
      href: '/cards',
    });
  }
  if (budgetPercent !== null && budgetPercent >= 90) {
    nextActions.push({
      priority: 2,
      title: 'Segure o orçamento do mês',
      detail: `Você já usou ${budgetPercent}% do limite. O valor seguro para gastar recalcula o restante por dia.`,
      impactAmount: money(Math.max(0, budgetLimit - budgetSpent)),
      href: '/budgets',
    });
  }
  const topAnomaly = anomalies[0];
  if (topAnomaly) {
    nextActions.push({
      priority: 3,
      title: `Revise o gasto fora do padrão em ${topAnomaly.description}`,
      detail: `Foram ${topAnomaly.ratio}x o valor típico desta descrição neste mês.`,
      impactAmount: topAnomaly.excess,
      href: '/history',
    });
  }
  const topDrift = categoryDrift.find((drift) => drift.status === 'subiu');
  if (topDrift) {
    nextActions.push({
      priority: 3,
      title: `Contenha a alta em ${topDrift.categoryName}`,
      detail: `A categoria subiu ${topDrift.changePercent}% contra a média histórica.`,
      impactAmount: topDrift.changeAmount,
      href: '/categories',
    });
  }
  if (subscriptionsMonthlyTotal > 0 && avgMonthlyIncome > 0 && subscriptionsMonthlyTotal / avgMonthlyIncome > 0.05) {
    nextActions.push({
      priority: 4,
      title: 'Audite assinaturas e recorrências',
      detail: 'Recorrências detectadas já somam uma fatia relevante da renda. Cancelar uma libera caixa todo mês.',
      impactAmount: subscriptionsMonthlyTotal,
      href: '/inteligencia',
    });
  }
  if (hasData && runwayMonths < 3 && avgMonthlyExpenses > 0) {
    nextActions.push({
      priority: 4,
      title: 'Construa fôlego de 3 meses',
      detail: 'Reserve automaticamente uma parte da renda até cobrir três meses de despesas médias.',
      impactAmount: money(Math.max(0, avgMonthlyExpenses * 3 - Math.max(0, liquidBalance))),
      href: '/goals',
    });
  }
  if (goalAcceleration && goalAcceleration.remaining > 0) {
    nextActions.push({
      priority: 5,
      title: `Acelere a meta ${goalAcceleration.goalName}`,
      detail: goalAcceleration.monthlyNeeded
        ? 'Este é o aporte mensal para chegar no prazo definido.'
        : 'Este aporte mensal sugerido mantém a meta avançando sem apertar o caixa.',
      impactAmount: goalAcceleration.monthlyNeeded || goalAcceleration.suggestedMonthly,
      href: '/goals',
    });
  }
  if (hasData && savingsRatePercent < 20 && avgMonthlyIncome > 0) {
    nextActions.push({
      priority: 5,
      title: 'Automatize a reserva no dia do salário',
      detail: 'Transferir antes de gastar é a forma mais confiável de sair da faixa atual de poupança.',
      impactAmount: money(Math.max(0, avgMonthlyIncome * 0.2 - Math.max(0, avgMonthlyNet))),
      href: '/goals',
    });
  }
  if (hasData && nextActions.length === 0) {
    nextActions.push({
      priority: 6,
      title: 'Mantenha o ritmo e eleve a meta',
      detail: 'Score, fôlego e cartão estão sob controle. Um aporte extra encurta o caminho da próxima meta.',
      impactAmount: money(avgMonthlyIncome * 0.05),
      href: '/inteligencia',
    });
  }
  nextActions.sort((a, b) => a.priority - b.priority);

  return {
    hasData,
    score,
    scoreLabel,
    factors,
    liquidBalance,
    avgMonthlyIncome,
    avgMonthlyExpenses,
    avgMonthlyNet,
    savingsRatePercent,
    currentMonthIncome,
    currentMonthExpenses,
    safeToSpend,
    safeToSpendPerDay,
    daysRemainingInMonth,
    runwayMonths,
    pendingExpenses,
    pendingIncome,
    lateAmount,
    futureCommitments,
    commitmentsNext30Days,
    cardDebt,
    cardLimit,
    cardUtilizationPercent,
    cardPressurePercent,
    cardPressureLevel,
    budgetLimit: money(budgetLimit),
    budgetSpent: money(budgetSpent),
    budgetPercent,
    rule503020: {
      needsPercent,
      wantsPercent,
      savingsPercent,
      needsAmount,
      wantsAmount,
      savingsAmount,
      diagnosis: ruleDiagnosis,
    },
    recurrences,
    subscriptionsMonthlyTotal,
    anomalies,
    categoryDrift,
    scenarios: buildScenarios(liquidBalance, avgMonthlyIncome, avgMonthlyExpenses, now),
    goalAcceleration,
    nextActions: nextActions.slice(0, 6),
  };
}
