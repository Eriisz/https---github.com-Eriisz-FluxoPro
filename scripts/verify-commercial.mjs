import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const { buildCommercialIntelligence, simulateCommercial } = loadTs(
  new URL('../src/lib/commercial-engine.ts', import.meta.url),
);

const NOW = new Date(2026, 11, 15, 12, 0, 0);
const categories = [
  { id: 'salary', userId: 'u', name: 'Salário', color: '#15803d', type: 'income' },
  { id: 'housing', userId: 'u', name: 'Moradia', color: '#2563eb', type: 'expense' },
  { id: 'food', userId: 'u', name: 'Alimentação', color: '#f59e0b', type: 'expense' },
  { id: 'transport', userId: 'u', name: 'Transporte', color: '#8b5cf6', type: 'expense' },
  { id: 'health', userId: 'u', name: 'Saúde', color: '#ec4899', type: 'expense' },
  { id: 'leisure', userId: 'u', name: 'Lazer', color: '#06b6d4', type: 'expense' },
  { id: 'subs', userId: 'u', name: 'Assinaturas', color: '#a855f7', type: 'expense' },
];

let seq = 0;
function monthlyPersona({ income, expenses, initialBalance, budgetLimit, goal, extra = [] }) {
  const transactions = [];
  for (let offset = 5; offset >= 0; offset -= 1) {
    const month = new Date(NOW.getFullYear(), NOW.getMonth() - offset, 1);
    const at = (day) => new Date(month.getFullYear(), month.getMonth(), day, 12).toISOString();
    transactions.push({
      id: `t${++seq}`, userId: 'u', description: 'Salário mensal', value: income,
      date: at(5), categoryId: 'salary', accountId: 'checking', type: 'income', status: 'RECEIVED',
    });
    for (const [description, amount, categoryId, day] of expenses) {
      transactions.push({
        id: `t${++seq}`, userId: 'u', description, value: -amount,
        date: at(day), categoryId, accountId: 'checking', type: 'expense', status: 'PAID',
      });
    }
  }
  transactions.push(...extra);
  return {
    accounts: [{ id: 'checking', userId: 'u', name: 'Conta principal', type: 'ContaCorrente', initialBalance }],
    categories,
    budgets: [{ id: 'b1', userId: 'u', month: '2026-12', limit: budgetLimit }],
    goals: goal ? [goal] : [],
    transactions,
    now: NOW,
  };
}

// 1) Orçamento apertado
const tight = buildCommercialIntelligence(monthlyPersona({
  income: 3500,
  initialBalance: 300,
  budgetLimit: 3400,
  goal: { id: 'g1', userId: 'u', name: 'Reserva', targetAmount: 10000, currentAmount: 1000, targetDate: '2027-12-01T12:00:00.000Z' },
  expenses: [
    ['Aluguel e condomínio', 1500, 'housing', 6],
    ['Mercado', 900, 'food', 12],
    ['Transporte', 400, 'transport', 16],
    ['Plano de saúde', 200, 'health', 19],
    ['Restaurantes e lazer', 300, 'leisure', 24],
    ['Streaming de vídeo', 39.9, 'subs', 8],
  ],
}));
assert.equal(tight.hasData, true);
assert.ok(tight.score < 55, `score apertado deveria ser baixo, veio ${tight.score}`);
assert.equal(tight.safeToSpend, 0, 'sem folga, valor seguro deve ser zero');
assert.ok(tight.runwayMonths < 1, `runway apertado < 1 mês, veio ${tight.runwayMonths}`);
assert.ok(tight.recurrences.some((r) => r.description === 'Streaming de vídeo'), 'streaming detectado como recorrência');
assert.ok(tight.nextActions.length >= 2, 'ações priorizadas para orçamento apertado');

// 2) Renda alta poupadora (+ anomalia no mês atual)
const saverInput = monthlyPersona({
  income: 18000,
  initialBalance: 20000,
  budgetLimit: 9000,
  goal: { id: 'g2', userId: 'u', name: 'Reserva de emergência', targetAmount: 90000, currentAmount: 20000, targetDate: '2028-08-01T12:00:00.000Z' },
  expenses: [
    ['Aluguel e condomínio', 3500, 'housing', 6],
    ['Mercado', 1000, 'food', 12],
    ['Transporte', 700, 'transport', 16],
    ['Plano de saúde', 800, 'health', 19],
    ['Restaurantes e lazer', 1200, 'leisure', 24],
    ['Streaming de vídeo', 39.9, 'subs', 8],
    ['Academia', 119, 'health', 10],
    ['Internet residencial', 99.9, 'housing', 15],
    ['Educação', 541.2, 'health', 20],
  ],
  extra: [{
    id: 'anomaly-1', userId: 'u', description: 'Mercado', value: -2400,
    date: new Date(2026, 11, 13, 12).toISOString(), categoryId: 'food',
    accountId: 'checking', type: 'expense', status: 'PAID',
  }],
});
const saver = buildCommercialIntelligence(saverInput);
assert.ok(saver.score >= 75, `score poupadora alto, veio ${saver.score}`);
assert.ok(saver.score > tight.score, 'poupadora pontua acima do orçamento apertado');
assert.ok(saver.safeToSpend > 3000, `valor seguro relevante, veio ${saver.safeToSpend}`);
assert.ok(saver.safeToSpendPerDay > 0 && saver.safeToSpendPerDay < saver.safeToSpend);
assert.ok(saver.runwayMonths >= 6, `runway confortável, veio ${saver.runwayMonths}`);
assert.ok(saver.savingsRatePercent > 40, `poupança alta, veio ${saver.savingsRatePercent}%`);
assert.ok(saver.recurrences.some((r) => r.description === 'Academia' && r.kind === 'assinatura provável'));
assert.ok(saver.subscriptionsMonthlyTotal >= 250, 'assinaturas somadas');
assert.ok(
  saver.anomalies.some((a) => a.description === 'Mercado' && a.excess >= 2000),
  'anomalia de mercado detectada',
);
assert.ok(
  saver.categoryDrift.some((d) => d.categoryName === 'Alimentação' && d.status === 'subiu'),
  'drift de alimentação detectado',
);
assert.equal(saver.scenarios.length, 3);
assert.equal(saver.scenarios[1].points.length, 13);
assert.ok(saver.scenarios[2].endingBalance > saver.scenarios[1].endingBalance, 'otimista > base');
assert.ok(saver.scenarios[1].endingBalance > saver.scenarios[0].endingBalance, 'base > conservador');
assert.ok(saver.goalAcceleration && saver.goalAcceleration.monthlyNeeded > 0, 'aporte da meta calculado');
assert.ok(saver.rule503020.savingsPercent >= 20, 'regra 50/30/20 reconhece poupança forte');

// Simulador: renda, corte e aporte extra movem o resultado na direção certa.
const simBase = simulateCommercial(saverInput, {});
const simIncome = simulateCommercial(saverInput, { incomeChangePercent: 10 });
const simCut = simulateCommercial(saverInput, { expenseCutPercent: 10 });
const simExtra = simulateCommercial(saverInput, { extraMonthlyContribution: 500 });
assert.ok(simIncome.endingBalance12m > simBase.endingBalance12m, 'renda maior eleva saldo projetado');
assert.ok(simCut.endingBalance12m > simBase.endingBalance12m, 'corte de despesas eleva saldo projetado');
assert.ok(simExtra.goal && simBase.goal && simExtra.goal.projected12m > simBase.goal.projected12m, 'aporte extra acelera a meta');
assert.equal(simExtra.totalExtraContributed, 6000);
assert.ok(simExtra.endingBalance12m < simBase.endingBalance12m, 'aporte extra sai do caixa livre');

// 3) Pressão de cartão e dívida
const cardInput = monthlyPersona({
  income: 6000,
  initialBalance: 1000,
  budgetLimit: 5500,
  goal: { id: 'g3', userId: 'u', name: 'Quitar cartão', targetAmount: 5000, currentAmount: 500, targetDate: null },
  expenses: [
    ['Aluguel e condomínio', 2000, 'housing', 6],
    ['Mercado', 1100, 'food', 12],
    ['Transporte', 500, 'transport', 16],
    ['Plano de saúde', 400, 'health', 19],
    ['Restaurantes e lazer', 900, 'leisure', 24],
    ['Streaming de vídeo', 39.9, 'subs', 8],
  ],
  extra: [
    ...[0, 1, 2].map((index) => ({
      id: `card-${index}`, userId: 'u', description: 'Eletrônicos parcelado', value: -1500,
      date: new Date(2026, 11 + index, 10, 12).toISOString(), categoryId: 'leisure',
      accountId: 'card', type: 'expense', status: 'PENDING',
      groupId: 'card-group', installments: { current: index + 1, total: 3 },
    })),
    {
      id: 'late-1', userId: 'u', description: 'Conta vencida', value: -600,
      date: new Date(2026, 10, 20, 12).toISOString(), categoryId: 'housing',
      accountId: 'checking', type: 'expense', status: 'LATE',
    },
  ],
});
cardInput.accounts.push({
  id: 'card', userId: 'u', name: 'Cartão principal', type: 'CartaoCredito',
  initialBalance: 0, limit: 5000, closingDay: 20, dueDay: 28,
});
const card = buildCommercialIntelligence(cardInput);
assert.equal(card.cardDebt, 4500);
assert.ok(card.cardUtilizationPercent >= 90, `uso do limite alto, veio ${card.cardUtilizationPercent}%`);
assert.ok(['alta', 'crítica'].includes(card.cardPressureLevel), `pressão alta, veio ${card.cardPressureLevel}`);
assert.equal(card.lateAmount, 600);
assert.ok(card.futureCommitments >= 4500, 'compromissos futuros incluem parcelas');
assert.ok(card.score < saver.score, 'pressão de cartão derruba o score');
assert.ok(card.nextActions.some((a) => /vencidos|cartão/i.test(a.title)), 'ação prioritária de dívida/cartão');
assert.ok(card.recurrences.some((r) => r.kind === 'parcela'), 'parcela reconhecida como recorrência');

// 4) Dados vazios e inválidos: diagnóstico seguro, sem quebrar.
const empty = buildCommercialIntelligence({ accounts: [], categories: [], budgets: [], goals: [], transactions: [], now: NOW });
assert.equal(empty.hasData, false);
assert.equal(empty.score, 0);
assert.equal(empty.safeToSpend, 0);
assert.equal(empty.runwayMonths, 0);
assert.equal(empty.recurrences.length, 0);
assert.equal(empty.anomalies.length, 0);
assert.equal(empty.scenarios[1].endingBalance, 0);
assert.ok(empty.nextActions.length >= 1, 'próxima ação de onboarding');
const invalid = buildCommercialIntelligence({
  accounts: [{ id: 'x', userId: 'u', name: 'X', type: 'ContaCorrente', initialBalance: Number.NaN }],
  categories: null,
  budgets: null,
  goals: [{ id: 'g', userId: 'u', name: 'Meta', targetAmount: Number.POSITIVE_INFINITY, currentAmount: -5, targetDate: 'inválida' }],
  transactions: [
    { id: 'bad1', userId: 'u', description: 'Quebrado', value: Number.NaN, date: 'não-é-data', categoryId: 'food', accountId: 'x', type: 'expense', status: 'PAID' },
    { id: 'bad2', userId: 'u', description: 'Zero', value: 0, date: NOW.toISOString(), categoryId: 'food', accountId: 'x', type: 'income', status: 'RECEIVED' },
  ],
  now: NOW,
});
assert.ok(Number.isFinite(invalid.score) && Number.isFinite(invalid.liquidBalance), 'inválidos não geram NaN');
assert.equal(simulateCommercial({ transactions: [], now: NOW }, { extraMonthlyContribution: 100 }).goal, null);

console.log(
  `Commercial simulations passed: tight score=${tight.score}, saver score=${saver.score}, ` +
  `card pressure=${card.cardPressureLevel} (${card.cardPressurePercent}% of income), empty/invalid safe.`,
);
