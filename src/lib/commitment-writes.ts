import { collection, deleteDoc, doc, setDoc, updateDoc, writeBatch, type Firestore } from 'firebase/firestore';
import type { Account, Commitment, Transaction } from './definitions';
import { prepareCardTransaction } from './cards';
import { isValidDayKey } from './calendar-engine';

export type CommitmentFormValues = Omit<Commitment, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'paidOccurrences'>;

export function validateCommitment(values: CommitmentFormValues): string | null {
  if (!values.description.trim()) return 'Descreva o compromisso.';
  if (!Number.isFinite(values.amount) || values.amount <= 0) return 'Informe um valor maior que zero.';
  if (!isValidDayKey(values.startDate)) return 'Informe uma data válida.';
  if (values.endDate && !isValidDayKey(values.endDate)) return 'Data final inválida.';
  if (values.endDate && values.endDate < values.startDate) return 'A data final é anterior à inicial.';
  if (values.installments) {
    const { current, total } = values.installments;
    if (!Number.isInteger(current) || !Number.isInteger(total) || current < 1 || total < 2 || current > total || total > 120) {
      return 'Parcelas inválidas: confira a parcela atual e o total.';
    }
  }
  if (![0, 1, 3, 7].includes(values.reminderDays)) return 'Lembrete inválido.';
  return null;
}

function clean(values: CommitmentFormValues): CommitmentFormValues {
  return {
    ...values,
    description: values.description.trim(),
    amount: Math.round(values.amount * 100) / 100,
    categoryId: values.categoryId || null,
    accountId: values.accountId || null,
    installments: values.installments ?? null,
    endDate: values.endDate || null,
    note: values.note?.trim() || '',
  };
}

export async function saveCommitment(
  db: Firestore, userId: string, values: CommitmentFormValues, existing?: Commitment,
): Promise<Commitment> {
  const error = validateCommitment(values);
  if (error) throw new Error(error);
  const now = new Date().toISOString();
  const commitment: Commitment = {
    ...clean(values),
    id: existing?.id ?? doc(collection(db, `users/${userId}/commitments`)).id,
    userId,
    paidOccurrences: existing?.paidOccurrences ?? [],
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  await setDoc(doc(db, `users/${userId}/commitments`, commitment.id), commitment);
  return commitment;
}

export async function deleteCommitment(db: Firestore, userId: string, commitmentId: string) {
  await deleteDoc(doc(db, `users/${userId}/commitments`, commitmentId));
}

/**
 * Baixa uma ocorrência: cria o lançamento real vinculado e marca a ocorrência
 * como paga no mesmo lote atômico — a projeção nunca conta os dois.
 */
export async function settleCommitmentOccurrence(
  db: Firestore, userId: string, commitment: Commitment, occurrenceDate: string,
  accounts: Account[],
): Promise<Transaction> {
  if ((commitment.paidOccurrences ?? []).some(item => item.date === occurrenceDate)) {
    throw new Error('Esta ocorrência já foi baixada.');
  }
  const account = accounts.find(item => item.id === commitment.accountId)
    ?? accounts.find(item => item.type !== 'CartaoCredito');
  if (!account) throw new Error('Cadastre uma conta para baixar este compromisso.');
  if (account.type === 'CartaoCredito' && commitment.type === 'income') {
    throw new Error('Receitas não podem ser baixadas em cartão de crédito.');
  }
  const transactionRef = doc(collection(db, `users/${userId}/transactions`));
  const base: Transaction = {
    id: transactionRef.id,
    userId,
    description: commitment.description,
    value: commitment.type === 'income' ? commitment.amount : -commitment.amount,
    date: `${occurrenceDate}T15:00:00.000Z`, // meio-dia em America/Bahia
    categoryId: commitment.categoryId ?? '',
    accountId: account.id,
    type: commitment.type,
    status: commitment.type === 'income' ? 'RECEIVED' : 'PAID',
    commitmentId: commitment.id,
    commitmentOccurrenceDate: occurrenceDate,
  };
  const transaction = account.type === 'CartaoCredito'
    ? prepareCardTransaction(base, account) : base;
  const batch = writeBatch(db);
  batch.set(transactionRef, transaction);
  batch.update(doc(db, `users/${userId}/commitments`, commitment.id), {
    paidOccurrences: [...(commitment.paidOccurrences ?? []), { date: occurrenceDate, transactionId: transaction.id }],
    updatedAt: new Date().toISOString(),
  });
  await batch.commit();
  return transaction;
}

/** Desfaz a baixa: apaga o lançamento gerado e reabre a ocorrência. */
export async function unsettleCommitmentOccurrence(
  db: Firestore, userId: string, commitment: Commitment, occurrenceDate: string,
) {
  const paid = (commitment.paidOccurrences ?? []).find(item => item.date === occurrenceDate);
  if (!paid) throw new Error('Esta ocorrência não está baixada.');
  const batch = writeBatch(db);
  batch.delete(doc(db, `users/${userId}/transactions`, paid.transactionId));
  batch.update(doc(db, `users/${userId}/commitments`, commitment.id), {
    paidOccurrences: (commitment.paidOccurrences ?? []).filter(item => item.date !== occurrenceDate),
    updatedAt: new Date().toISOString(),
  });
  await batch.commit();
}

export async function touchCommitment(db: Firestore, userId: string, commitmentId: string) {
  await updateDoc(doc(db, `users/${userId}/commitments`, commitmentId), { updatedAt: new Date().toISOString() });
}
