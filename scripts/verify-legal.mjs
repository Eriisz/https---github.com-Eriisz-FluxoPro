import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

const legal = loadTs(new URL('../src/lib/legal.ts', import.meta.url));

// Configuração: nenhum dado pessoal inventado; pendências listadas.
assert.ok(Array.isArray(legal.legalConfigPending()));
for (const value of Object.values(legal.LEGAL_CONFIG)) {
  assert.ok(value === null || typeof value === 'string');
}

// Aceite versionado.
const acceptance = legal.buildLegalAcceptance('signup-checkbox', new Date('2026-12-12T12:00:00Z'));
assert.equal(acceptance.termsVersion, legal.LEGAL_VERSIONS.terms);
assert.equal(acceptance.privacyVersion, legal.LEGAL_VERSIONS.privacy);
assert.equal(acceptance.acceptedAt, '2026-12-12T12:00:00.000Z');
assert.equal(legal.needsLegalAcceptance(acceptance), false);
assert.equal(legal.needsLegalAcceptance(null), true);
assert.equal(
  legal.needsLegalAcceptance({ ...acceptance, termsVersion: '1.0.0' }),
  true,
);

// Exportação JSON completa com dados fictícios (formato demo).
const collections = {
  accounts: [
    { id: 'checking', userId: 'demo', name: 'Conta principal', type: 'ContaCorrente', initialBalance: 1000 },
    { id: 'card', userId: 'demo', name: 'Cartão; principal', type: 'CartaoCredito', initialBalance: 0, limit: 5000 },
  ],
  categories: [
    { id: 'salary', userId: 'demo', name: 'Salário', type: 'income', color: '#15803d' },
    { id: 'food', userId: 'demo', name: 'Alimentação', type: 'expense', color: '#f59e0b' },
  ],
  budgets: [{ id: 'b1', userId: 'demo', limit: 7200, month: '2026-12' }],
  goals: [{ id: 'g1', userId: 'demo', name: 'Reserva', targetAmount: 30000, currentAmount: 1000, targetDate: null }],
  transactions: [
    {
      id: 't2', userId: 'demo', description: 'Mercado "da esquina"; centro', value: -880.5,
      date: '2026-12-12T12:00:00.000Z', categoryId: 'food', accountId: 'checking',
      type: 'expense', status: 'PAID',
    },
    {
      id: 't1', userId: 'demo', description: 'Salário mensal', value: 12800,
      date: '2026-12-05T12:00:00.000Z', categoryId: 'salary', accountId: 'checking',
      type: 'income', status: 'RECEIVED',
    },
    {
      id: 't3', userId: 'demo', description: 'Computador parcelado', value: -300,
      date: '2026-12-10T12:00:00.000Z', categoryId: 'food', accountId: 'card',
      type: 'expense', status: 'PENDING', invoiceMonth: '2026-12',
      invoiceDueDate: '2026-12-28', installments: { current: 1, total: 3 },
    },
  ],
};
collections.commitments = [
  { id: 'c1', userId: 'demo', description: 'Aluguel', amount: 2800, type: 'expense', startDate: '2027-01-06', recurrence: 'monthly', reminderDays: 3 },
];
const exported = legal.buildDataExport({
  profile: { id: 'demo', name: 'Pessoa Demo', phoneNumber: '000', legalAcceptance: acceptance },
  collections,
  now: new Date('2026-12-12T12:00:00Z'),
});
assert.equal(exported.format, 'fluxopro-data-export');
assert.equal(exported.profile.name, 'Pessoa Demo');
assert.equal(exported.accounts.length, 2);
assert.equal(exported.transactions.length, 3);
assert.equal(exported.commitments.length, 1);
assert.deepEqual(
  Object.keys(exported).sort(),
  ['accounts', 'budgets', 'categories', 'commitments', 'exportedAt', 'format', 'formatVersion', 'goals', 'profile', 'transactions'],
);
JSON.parse(JSON.stringify(exported)); // serializável

// CSV de lançamentos: cabeçalho, ordenação, decimal pt-BR, escape e nomes.
const csv = legal.transactionsToCsv(collections.transactions, collections.accounts, collections.categories);
const lines = csv.replace(/^\uFEFF/, '').trim().split('\r\n');
assert.equal(lines.length, 4);
assert.ok(lines[0].startsWith('data;descricao;tipo;valor;status;conta;categoria'));
assert.ok(lines[1].startsWith('2026-12-05;Salário mensal;receita;12800,00;RECEIVED;Conta principal;Salário'));
assert.ok(lines[2].includes('"Cartão; principal"'));
assert.ok(lines[3].includes('"Mercado ""da esquina""; centro"'));
assert.ok(lines[3].includes('-880,50'));

// Coleções de exclusão/exportação cobrem o modelo real.
assert.deepEqual([...legal.USER_DATA_COLLECTIONS], [
  'accounts', 'categories', 'budgets', 'goals', 'transactions', 'commitments',
]);

console.log('verify:legal OK — aceite versionado, exportação JSON/CSV e coleções conferidos.');
