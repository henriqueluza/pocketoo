import type { CurrencyCode, Money } from './money';

export type UserId = string;
export type WorkspaceId = string;
export type AccountId = string;
export type CategoryId = string;
export type ProjectId = string;
export type TransactionId = string;
export type InvoiceId = string;
export type RecurringId = string;
export type DebtId = string;
export type LinkId = string;

/** Data de calendário `AAAA-MM-DD`, sem hora nem fuso. */
export type IsoDate = string;
/** Mês de referência `AAAA-MM`. */
export type YearMonth = string;

export type WorkspaceType = 'personal' | 'business';
export type WorkspaceRole = 'owner' | 'member';

export interface Workspace {
  readonly id: WorkspaceId;
  readonly type: WorkspaceType;
  readonly name: string;
  readonly baseCurrency: CurrencyCode;
  readonly members: Readonly<Record<UserId, WorkspaceRole>>;
}

interface AccountBase {
  readonly id: AccountId;
  readonly workspaceId: WorkspaceId;
  readonly name: string;
}

export interface CashAccount extends AccountBase {
  readonly type: 'checking' | 'wallet';
}

export interface CreditCardAccount extends AccountBase {
  readonly type: 'credit_card';
  /** Dia do mês (1 a 31) em que a fatura fecha. */
  readonly closingDay: number;
  /** Dia do mês (1 a 31) em que a fatura vence. */
  readonly dueDay: number;
  readonly limit: Money;
}

export type Account = CashAccount | CreditCardAccount;

export interface Category {
  readonly id: CategoryId;
  readonly workspaceId: WorkspaceId;
  readonly name: string;
  /** Chave do mascote em `docs/design/mascotes/`. */
  readonly mascot: string;
  readonly color: string;
  /** `true` quando foi criada pela pessoa, e não veio do conjunto inicial. */
  readonly custom: boolean;
}

/** Evento ou projeto do espaço Empresa. */
export interface Project {
  readonly id: ProjectId;
  readonly workspaceId: WorkspaceId;
  readonly name: string;
  readonly budget?: Money;
}

/** Parcela `number` de `of` de uma compra; `groupId` une as parcelas da mesma compra. */
export interface Installment {
  readonly number: number;
  readonly of: number;
  readonly groupId: string;
}

/** O lançamento é deste espaço, mas o dinheiro saiu de uma conta de outro espaço. */
export interface CrossWorkspaceFunding {
  readonly fundingWorkspaceId: WorkspaceId;
  readonly linkId: LinkId;
}

interface TransactionBase {
  readonly id: TransactionId;
  /** Espaço de quem teve o gasto ou a entrada. */
  readonly workspaceId: WorkspaceId;
  readonly amount: Money;
  readonly date: IsoDate;
  readonly accountId: AccountId;
  readonly description?: string;
  readonly projectId?: ProjectId;
  readonly recurringId?: RecurringId;
  readonly crossWorkspace?: CrossWorkspaceFunding;
}

export interface ExpenseTransaction extends TransactionBase {
  readonly kind: 'expense';
  readonly categoryId: CategoryId;
  readonly installment?: Installment;
  readonly invoiceId?: InvoiceId;
}

export interface IncomeTransaction extends TransactionBase {
  readonly kind: 'income';
  readonly categoryId?: CategoryId;
}

export interface TransferTransaction extends TransactionBase {
  readonly kind: 'transfer';
  readonly destinationAccountId: AccountId;
}

export type Transaction = ExpenseTransaction | IncomeTransaction | TransferTransaction;
export type TransactionKind = Transaction['kind'];

export type InvoiceStatus = 'open' | 'closed' | 'paid';

/** Fatura de um cartão em um mês. */
export interface Invoice {
  readonly id: InvoiceId;
  readonly workspaceId: WorkspaceId;
  readonly accountId: AccountId;
  readonly month: YearMonth;
  readonly total: Money;
  readonly status: InvoiceStatus;
}

/** Assinatura ou gasto fixo mensal. */
export interface Recurring {
  readonly id: RecurringId;
  readonly workspaceId: WorkspaceId;
  readonly kind: 'subscription' | 'fixed';
  readonly name: string;
  readonly amount: Money;
  readonly dayOfMonth: number;
  readonly categoryId: CategoryId;
  readonly accountId?: AccountId;
  readonly active: boolean;
}

export interface DebtInstallment {
  readonly dueDate: IsoDate;
  readonly amount: Money;
  readonly paidOn?: IsoDate;
}

/** Empréstimo ou dívida com cronograma de parcelas. */
export interface Debt {
  readonly id: DebtId;
  readonly workspaceId: WorkspaceId;
  readonly name: string;
  readonly principal: Money;
  readonly schedule: readonly DebtInstallment[];
}

/** Limites de um mês; o `id` é o próprio mês de referência. */
export interface Budget {
  readonly id: YearMonth;
  readonly workspaceId: WorkspaceId;
  readonly total?: Money;
  readonly byCategory: Readonly<Record<CategoryId, Money>>;
}

export type LinkKind = 'reimbursable' | 'reimbursement' | 'capital_contribution' | 'withdrawal';

/** Registro do livro Pessoal↔Empresa, visível aos dois espaços. */
export interface Link {
  readonly id: LinkId;
  readonly kind: LinkKind;
  /** Espaço de onde o dinheiro saiu. */
  readonly fromWorkspaceId: WorkspaceId;
  /** Espaço a favor de quem o dinheiro foi usado ou entregue. */
  readonly toWorkspaceId: WorkspaceId;
  readonly amount: Money;
  readonly date: IsoDate;
  readonly transactionId?: TransactionId;
  /** Em devolução e aporte: o vínculo reembolsável que este registro abate. */
  readonly settlesLinkId?: LinkId;
}
