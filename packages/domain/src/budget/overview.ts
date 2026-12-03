import type { Budget, CategoryId, Invoice, IsoDate, Transaction, YearMonth } from '../entities';
import { Money, type CurrencyCode } from '../money';
import { limitStatus, type LimitStatus } from './limits';

export interface BudgetOverviewInput {
  readonly budget: Budget;
  readonly transactions: readonly Transaction[];
  /** Faturas do espaço: gasto com `invoiceId` conta no mês da fatura, não no da compra. */
  readonly invoices?: readonly Invoice[];
  /** Moeda base do espaço, usada nos totais quando não há gasto nem limite. */
  readonly currency: CurrencyCode;
  readonly today: IsoDate;
  readonly warningPercent?: number;
}

export interface BudgetOverview {
  readonly month: YearMonth;
  readonly spent: Money;
  readonly spentByCategory: Readonly<Record<CategoryId, Money>>;
  /** Ausente quando o mês não tem limite total; `remaining` é o "ainda pode gastar". */
  readonly total?: LimitStatus;
  /** Só as categorias com limite definido. */
  readonly byCategory: Readonly<Record<CategoryId, LimitStatus>>;
  /** Dias que faltam no mês, contando hoje; zero em mês que já acabou. */
  readonly daysLeft: number;
  /** "Ainda pode gastar" dividido pelos dias que faltam, arredondado para baixo. */
  readonly dailyAllowance?: Money;
}

/** Gastos do mês do `budget` contra os limites. Entradas e transferências não contam. */
export function budgetOverview(input: BudgetOverviewInput): BudgetOverview {
  const { budget, currency, today, warningPercent } = input;
  const month = budget.id;
  const invoiceMonth = new Map(
    (input.invoices ?? []).map((invoice) => [invoice.id, invoice.month]),
  );
  const spentByCategory: Record<CategoryId, Money> = {};
  let spent = Money.zero(currency);
  for (const t of input.transactions) {
    if (t.kind !== 'expense' || t.workspaceId !== budget.workspaceId) continue;
    const countsIn = (t.invoiceId && invoiceMonth.get(t.invoiceId)) || t.date.slice(0, 7);
    if (countsIn !== month) continue;
    spent = spent.add(t.amount);
    spentByCategory[t.categoryId] = (spentByCategory[t.categoryId] ?? Money.zero(currency)).add(
      t.amount,
    );
  }
  const byCategory: Record<CategoryId, LimitStatus> = {};
  for (const [categoryId, limit] of Object.entries(budget.byCategory)) {
    byCategory[categoryId] = limitStatus(
      spentByCategory[categoryId] ?? Money.zero(currency),
      limit,
      warningPercent,
    );
  }
  const total = budget.total && limitStatus(spent, budget.total, warningPercent);
  const [year, monthNumber] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year ?? 0, monthNumber ?? 1, 0)).getUTCDate();
  const thisMonth = today.slice(0, 7);
  const daysLeft =
    thisMonth > month
      ? 0
      : thisMonth < month
        ? daysInMonth
        : daysInMonth - Number(today.slice(8, 10)) + 1;
  const dailyAllowance =
    total &&
    Money.of(daysLeft > 0 ? Math.floor(total.remaining.amountMinor / daysLeft) : 0, currency);
  return { month, spent, spentByCategory, total, byCategory, daysLeft, dailyAllowance };
}
