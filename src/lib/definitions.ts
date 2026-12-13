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
    
    