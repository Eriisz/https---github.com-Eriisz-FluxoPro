/**
 * Ponto único de configuração jurídica do FluxoPro.
 *
 * Preenchido em 12/12/2026 com autorização expressa da operadora para
 * publicação pública do nome e do e-mail abaixo como controlador, canal do
 * encarregado/DPO e suporte. O documento do controlador não é divulgado.
 */

export const LEGAL_CONFIG = {
  /** Nome/razão social de quem opera o FluxoPro (controlador, LGPD art. 5º, VI). */
  controllerName: 'Eris' as string | null,
  /** CNPJ ou CPF do controlador, se for o caso de divulgar. */
  controllerDocument: null as string | null,
  /** Cidade/UF do controlador (usada também como referência de foro). */
  controllerCity: 'Salvador/BA' as string | null,
  /** Canal do encarregado pelo tratamento de dados (DPO, LGPD art. 41). */
  dpoEmail: 'eriisz188@gmail.com' as string | null,
  /** E-mail público de suporte. */
  supportEmail: 'eriisz188@gmail.com' as string | null,
} as const;

export function legalConfigPending(): string[] {
  const pending: string[] = [];
  if (!LEGAL_CONFIG.controllerName) pending.push('identificação do controlador (nome/razão social)');
  if (!LEGAL_CONFIG.dpoEmail) pending.push('canal do encarregado/DPO');
  if (!LEGAL_CONFIG.supportEmail) pending.push('e-mail de suporte');
  return pending;
}

export const LEGAL_VERSIONS = {
  terms: '2.2.0',
  privacy: '2.2.0',
  cookies: '1.0.0',
} as const;

/** Data de vigência das versões atuais (ISO). */
export const LEGAL_EFFECTIVE_DATE = '2026-12-29';

export const LEGAL_HISTORY: Array<{
  document: 'Termos de uso' | 'Privacidade' | 'Cookies e armazenamento local';
  version: string;
  date: string;
  summary: string;
}> = [
  {
    document: 'Termos de uso',
    version: '2.2.0',
    date: '2026-12-29',
    summary:
      'Calendário financeiro com compromissos agendados manualmente e projeção diária de saldo: a projeção é estimativa baseada nos dados cadastrados, sem conexão bancária.',
  },
  {
    document: 'Termos de uso',
    version: '2.1.0',
    date: '2026-12-12',
    summary:
      'Recuperação de acesso por e-mail e por SMS (celular verificado), responsabilidades sobre e-mail/celular cadastrados e códigos de verificação.',
  },
  {
    document: 'Termos de uso',
    version: '2.0.0',
    date: '2026-12-12',
    summary:
      'Versão completa: objeto e limites do serviço, elegibilidade, conta, planos/renovação/cancelamento/reembolso, uso aceitável, propriedade intelectual, disponibilidade, responsabilidade, encerramento e foro.',
  },
  {
    document: 'Termos de uso',
    version: '1.0.0',
    date: '2026-12-09',
    summary: 'Versão inicial publicada com a página comercial.',
  },
  {
    document: 'Privacidade',
    version: '2.2.0',
    date: '2026-12-29',
    summary:
      'Compromissos agendados do calendário financeiro (descrição, valor, datas, recorrência, parcelas e lembretes) incluídos na exportação e na exclusão de conta.',
  },
  {
    document: 'Privacidade',
    version: '2.1.0',
    date: '2026-12-12',
    summary:
      'E-mail real de login/recuperação e celular verificado por SMS: finalidades, bases legais e operadores de autenticação e envio de códigos.',
  },
  {
    document: 'Privacidade',
    version: '2.0.0',
    date: '2026-12-12',
    summary:
      'Versão completa LGPD: controlador e encarregado, categorias de dados, finalidades e bases legais, operadores, transferência internacional, retenção, direitos do titular, decisões automatizadas, incidentes e menores.',
  },
  {
    document: 'Privacidade',
    version: '1.0.0',
    date: '2026-12-09',
    summary: 'Versão inicial publicada com a página comercial.',
  },
  {
    document: 'Cookies e armazenamento local',
    version: '1.0.0',
    date: '2026-12-12',
    summary:
      'Primeira versão: descreve apenas armazenamento essencial de autenticação e preferências e a medição de desempenho da Vercel Speed Insights, sem rastreamento publicitário.',
  },
];

export type LegalAcceptance = {
  termsVersion: string;
  privacyVersion: string;
  cookiesVersion: string;
  /** ISO 8601 com fuso. */
  acceptedAt: string;
  /** Como o aceite foi coletado. */
  method: 'signup-checkbox' | 'in-app-banner' | 'settings';
};

export type OptionalConsents = {
  /** Lembretes/notificações do app (opcional, revogável). */
  notifications?: boolean;
  notificationsUpdatedAt?: string;
  /** Comunicações sobre novidades do produto (opcional, revogável). */
  productCommunications?: boolean;
  productCommunicationsUpdatedAt?: string;
};

export function buildLegalAcceptance(
  method: LegalAcceptance['method'],
  now: Date = new Date(),
): LegalAcceptance {
  return {
    termsVersion: LEGAL_VERSIONS.terms,
    privacyVersion: LEGAL_VERSIONS.privacy,
    cookiesVersion: LEGAL_VERSIONS.cookies,
    acceptedAt: now.toISOString(),
    method,
  };
}

/** True quando o perfil não tem aceite registrado ou aceitou versão antiga. */
export function needsLegalAcceptance(
  acceptance: LegalAcceptance | null | undefined,
): boolean {
  if (!acceptance) return true;
  return (
    acceptance.termsVersion !== LEGAL_VERSIONS.terms ||
    acceptance.privacyVersion !== LEGAL_VERSIONS.privacy
  );
}

/** Coleções do usuário no Firestore (subcoleções de users/{uid}). */
export const USER_DATA_COLLECTIONS = [
  'accounts',
  'categories',
  'budgets',
  'goals',
  'transactions',
  'commitments',
] as const;

export type UserDataCollection = (typeof USER_DATA_COLLECTIONS)[number];

export type DataExport = {
  exportedAt: string;
  format: 'fluxopro-data-export';
  formatVersion: 1;
  profile: Record<string, unknown> | null;
  accounts: Array<Record<string, unknown>>;
  categories: Array<Record<string, unknown>>;
  budgets: Array<Record<string, unknown>>;
  goals: Array<Record<string, unknown>>;
  transactions: Array<Record<string, unknown>>;
  commitments: Array<Record<string, unknown>>;
};

export function buildDataExport(input: {
  profile: Record<string, unknown> | null;
  collections: Record<UserDataCollection, Array<Record<string, unknown>>>;
  now?: Date;
}): DataExport {
  return {
    exportedAt: (input.now ?? new Date()).toISOString(),
    format: 'fluxopro-data-export',
    formatVersion: 1,
    profile: input.profile,
    accounts: input.collections.accounts,
    categories: input.collections.categories,
    budgets: input.collections.budgets,
    goals: input.collections.goals,
    transactions: input.collections.transactions,
    commitments: input.collections.commitments,
  };
}

function csvCell(value: unknown): string {
  const text = value === null || value === undefined ? '' : String(value);
  return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * CSV de lançamentos (separador ';', decimal com vírgula) para abrir em
 * planilhas em português. Resolve nomes de conta/categoria quando possível.
 */
export function transactionsToCsv(
  transactions: Array<Record<string, unknown>>,
  accounts: Array<Record<string, unknown>> = [],
  categories: Array<Record<string, unknown>> = [],
): string {
  const accountName = new Map(accounts.map((a) => [String(a.id), String(a.name ?? '')]));
  const categoryName = new Map(categories.map((c) => [String(c.id), String(c.name ?? '')]));
  const header = [
    'data',
    'descricao',
    'tipo',
    'valor',
    'status',
    'conta',
    'categoria',
    'mes_fatura',
    'vencimento_fatura',
    'pago_em',
    'parcela_atual',
    'parcela_total',
    'id',
  ];
  const rows = [...transactions]
    .sort((a, b) => String(a.date ?? '').localeCompare(String(b.date ?? '')))
    .map((t) => {
      const installments = (t.installments ?? {}) as Record<string, unknown>;
      const value = typeof t.value === 'number' ? t.value.toFixed(2).replace('.', ',') : t.value;
      return [
        typeof t.date === 'string' ? t.date.slice(0, 10) : t.date,
        t.description,
        t.type === 'income' ? 'receita' : t.type === 'expense' ? 'despesa' : t.type,
        value,
        t.status,
        accountName.get(String(t.accountId)) ?? t.accountId,
        categoryName.get(String(t.categoryId)) ?? t.categoryId,
        t.invoiceMonth,
        t.invoiceDueDate,
        typeof t.paidAt === 'string' ? t.paidAt.slice(0, 10) : t.paidAt,
        installments.current,
        installments.total,
        t.id,
      ]
        .map(csvCell)
        .join(';');
    });
  // BOM para o Excel reconhecer UTF-8.
  return '\uFEFF' + [header.join(';'), ...rows].join('\r\n') + '\r\n';
}

/** Chaves de armazenamento local usadas pelo app (para limpar na exclusão). */
export const LOCAL_STORAGE_KEYS = [
  'theme',
  'palette',
  'colorblind',
  'compact',
  'isBalanceVisible',
  'fluxopro-saved-searches',
] as const;
