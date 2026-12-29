import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const engine = loadTs(new URL('../src/lib/calendar-engine.ts', import.meta.url));
const { addMonthsClamped, bahiaDayKey, buildCalendarMonth, expandCommitment, upcomingCommitments } = engine;

const base = {
  userId: 'u1', categoryId: null, accountId: 'checking', reminderDays: 3,
  createdAt: '2026-12-01T12:00:00.000Z', updatedAt: '2026-12-01T12:00:00.000Z',
};
const commitment = (patch) => ({ ...base, id: 'c1', description: 'Aluguel', amount: 1000, type: 'expense', startDate: '2027-01-31', recurrence: 'monthly', ...patch });

// Dia 31 prende em fevereiro e volta em março; virada de ano.
assert.equal(addMonthsClamped('2027-01-31', 1), '2027-02-28');
assert.equal(addMonthsClamped('2027-01-31', 2), '2027-03-31');
assert.equal(addMonthsClamped('2026-12-31', 1), '2027-01-31');
assert.equal(addMonthsClamped('2028-01-31', 1), '2028-02-29'); // bissexto

// Fuso America/Bahia: 02:30Z ainda é o dia anterior em Salvador (UTC-3).
assert.equal(bahiaDayKey('2027-01-10T02:30:00.000Z'), '2027-01-09');
assert.equal(bahiaDayKey('2027-01-10'), '2027-01-10');

// Recorrência mensal dia 31 ao longo de fevereiro.
const rent = expandCommitment(commitment({}), '2027-01-01', '2027-04-30');
assert.deepEqual(rent.map(item => item.date), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);

// Parcelas: começa na 2/4 e gera só as restantes, com rótulo.
const installments = expandCommitment(
  commitment({ startDate: '2027-01-14', installments: { current: 2, total: 4 } }),
  '2027-01-01', '2027-12-31',
);
assert.deepEqual(installments.map(item => item.date), ['2027-01-14', '2027-02-14', '2027-03-14']);
assert.equal(installments[0].installmentLabel, 'Parcela 2/4');

// Semanal, anual, única, endDate e valores inválidos.
assert.equal(expandCommitment(commitment({ recurrence: 'weekly', startDate: '2027-01-04' }), '2027-01-01', '2027-01-31').length, 4);
assert.deepEqual(
  expandCommitment(commitment({ recurrence: 'yearly', startDate: '2028-02-29' }), '2028-01-01', '2032-12-31').map(item => item.date),
  ['2028-02-29', '2029-02-28', '2030-02-28', '2031-02-28', '2032-02-29'],
);
assert.equal(expandCommitment(commitment({ recurrence: 'none' }), '2027-01-01', '2027-12-31').length, 1);
assert.equal(expandCommitment(commitment({ endDate: '2027-02-15' }), '2027-01-01', '2027-12-31').length, 1);
assert.equal(expandCommitment(commitment({ amount: 0 }), '2027-01-01', '2027-12-31').length, 0);
assert.equal(expandCommitment(commitment({ amount: Number.NaN }), '2027-01-01', '2027-12-31').length, 0);
assert.equal(expandCommitment(commitment({ startDate: '2027-02-30' }), '2027-01-01', '2027-12-31').length, 0);

const accounts = [
  { id: 'checking', userId: 'u1', name: 'Conta', type: 'ContaCorrente', initialBalance: 500 },
  { id: 'card', userId: 'u1', name: 'Cartão', type: 'CartaoCredito', initialBalance: 0, limit: 5000, closingDay: 20, dueDay: 28 },
];
const transactions = [
  { id: 't0', userId: 'u1', description: 'Saldo anterior', value: 1000, date: '2026-12-20T15:00:00.000Z', categoryId: '', accountId: 'checking', type: 'income', status: 'RECEIVED' },
  { id: 't1', userId: 'u1', description: 'Mercado', value: -200, date: '2027-01-10T15:00:00.000Z', categoryId: '', accountId: 'checking', type: 'expense', status: 'PAID' },
  { id: 't2', userId: 'u1', description: 'Compra cartão', value: -300, date: '2027-01-05T15:00:00.000Z', categoryId: '', accountId: 'card', type: 'expense', status: 'PENDING', invoiceMonth: '2027-01', invoiceClosingDate: '2027-01-20', invoiceDueDate: '2027-01-28' },
  { id: 't3', userId: 'u1', description: 'Freela', value: 800, date: '2027-01-15T15:00:00.000Z', categoryId: '', accountId: 'checking', type: 'income', status: 'PENDING' },
];
const salary = commitment({ id: 'salary', description: 'Salário', amount: 2000, type: 'income', startDate: '2027-01-05' });
const bigBill = commitment({ id: 'bill', description: 'Conta grande', amount: 5000, startDate: '2027-01-20', recurrence: 'none' });

const january = buildCalendarMonth({
  accounts, transactions, commitments: [salary, bigBill], year: 2027, month: 0,
  today: new Date('2027-01-02T15:00:00.000Z'),
});
assert.equal(january.days.length, 31);
assert.equal(january.startingBalance, 1500); // 500 inicial + 1000 baixado antes
assert.equal(january.days[4].balance, 3500); // dia 5: +2000 salário agendado
assert.equal(january.days[9].balance, 3300); // dia 10: -200 mercado
assert.equal(january.days[14].balance, 4100); // dia 15: +800 pendente
assert.equal(january.days[19].balance, -900); // dia 20: -5000 compromisso
assert.equal(january.days[19].state, 'aperto');
assert.equal(january.days[27].balance, -1200); // dia 28: fatura -300 uma vez só
assert.equal(january.lowestBalance, -1200);
assert.equal(january.lowestDate, '2027-01-28');
assert.equal(january.endingBalance, -1200);
assert.equal(january.totalIncome, 2800);
assert.equal(january.totalExpense, 5500);
// Compra de cartão não aparece no dia da compra, só a fatura no vencimento.
assert.equal(january.days[4].items.some(item => item.title === 'Compra cartão'), false);
assert.equal(january.days[27].items[0].kind, 'invoice');

// Baixa sem duplicar: ocorrência paga vira lançamento e sai da projeção.
const paidSalary = { ...salary, paidOccurrences: [{ date: '2027-01-05', transactionId: 't-salary' }] };
const salaryTx = { id: 't-salary', userId: 'u1', description: 'Salário', value: 2000, date: '2027-01-05T15:00:00.000Z', categoryId: '', accountId: 'checking', type: 'income', status: 'RECEIVED', commitmentId: 'salary', commitmentOccurrenceDate: '2027-01-05' };
const withPaid = buildCalendarMonth({
  accounts, transactions: [...transactions, salaryTx], commitments: [paidSalary, bigBill],
  year: 2027, month: 0, today: new Date('2027-01-02T15:00:00.000Z'),
});
assert.equal(withPaid.days[4].balance, 3500); // igual: contou uma vez só
assert.equal(withPaid.days[4].items.filter(item => item.title === 'Salário').length, 1);

// Fevereiro tem 28 dias e o compromisso dia 31 cai no dia 28.
const february = buildCalendarMonth({
  accounts, transactions: [], commitments: [commitment({})], year: 2027, month: 1,
  today: new Date('2027-01-02T15:00:00.000Z'),
});
assert.equal(february.days.length, 28);
assert.equal(february.days[27].items[0].title, 'Aluguel');

// Próximos 7 dias inclui atrasado não baixado e exclui baixado.
const upcoming = upcomingCommitments(
  [commitment({ id: 'a', startDate: '2027-01-03', recurrence: 'none' }),
   commitment({ id: 'b', startDate: '2027-01-09', recurrence: 'none' }),
   commitment({ id: 'c', startDate: '2027-01-20', recurrence: 'none' }),
   { ...commitment({ id: 'd', startDate: '2027-01-06', recurrence: 'none' }), paidOccurrences: [{ date: '2027-01-06', transactionId: 'x' }] }],
  new Date('2027-01-05T15:00:00.000Z'), 7,
);
assert.deepEqual(upcoming.map(item => item.commitment.id), ['a', 'b']);

console.log('verify:calendar OK — projeção diária, recorrências, parcelas, dia 31, fevereiro, fatura, baixa sem duplicar e aperto.');
