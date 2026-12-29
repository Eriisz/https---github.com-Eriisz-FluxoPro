export type Transaction = {
  id: string;
  userId: string;
  value: number;
  date: string; // ISO string
  categoryId: string; // ID of the category for relations
  accountId: string; // ID of the account for relations
  description: string;
  groupId?: string | null;
  installments?: {
    current: number;
    total: number;
  };
  type: 'income' | 'expense';
  status: 'PAID' | 'PENDING' | 'RECEIVED' | 'LATE';
  invoiceMonth?: string;
  invoiceClosingDate?: string;
  invoiceDueDate?: string;
  paidFromAccountId?: string;
  paidAt?: string;
  /** Lançamento gerado ao baixar uma ocorrência de compromisso do calendário. */
  commitmentId?: string;
  commitmentOccurrenceDate?: string; // YYYY-MM-DD
};

export type Account = {
  id: string;
  userId: string;
  name: string;
  type: 'ContaCorrente' | 'CartaoCredito' | 'Investimento' | 'Outro';
  initialBalance: number;
  limit?: number | null;
  closingDay?: number | null;
  dueDay?: number | null;
};

export type Category = {
  id: string;
  userId: string;
  name: string;
  color: string;
  type: 'income' | 'expense';
};

export type Budget = {
  id: string;
  userId: string;
  limit: number;
  month: string; // YYYY-MM
  categoryId?: string | null;
};

export type Goal = {
  id: string;
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null; // ISO string, or null to save until the target amount is reached
};

export type User = {
    id: string;
    name: string;
    phoneNumber: string;
    /** E-mail real de login/recuperação (contas novas e migradas). */
    email?: string;
    /** E-mail aguardando confirmação para virar login/recuperação. */
    recoveryEmail?: string;
    recoveryEmailPendingSince?: string;
    /** Celular verificado por SMS e vinculado no Firebase Auth (E.164). */
    verifiedPhoneNumber?: string;
    phoneVerifiedAt?: string;
    createdAt: string;
    legalAcceptance?: import('@/lib/legal').LegalAcceptance;
    consents?: import('@/lib/legal').OptionalConsents;
}
    
    
/** Compromisso agendado do calendário financeiro (sem Open Finance: cadastro manual). */
export type Commitment = {
  id: string;
  userId: string;
  description: string;
  /** Valor positivo; o sinal vem de `type`. */
  amount: number;
  type: 'income' | 'expense';
  /** Primeira ocorrência (YYYY-MM-DD, dia civil America/Bahia). */
  startDate: string;
  categoryId?: string | null;
  accountId?: string | null;
  recurrence: 'none' | 'weekly' | 'monthly' | 'yearly';
  /** Parcelas: ocorrência inicial é a parcela `current` de `total` (mensal). */
  installments?: { current: number; total: number } | null;
  /** Última data possível de ocorrência (YYYY-MM-DD), opcional. */
  endDate?: string | null;
  reminderDays: 0 | 1 | 3 | 7;
  note?: string;
  /** Ocorrências baixadas: geraram lançamento real, não entram de novo na projeção. */
  paidOccurrences?: Array<{ date: string; transactionId: string }>;
  createdAt: string;
  updatedAt: string;
};
