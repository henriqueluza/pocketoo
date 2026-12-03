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
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || !/^\d{4}-\d{2}-\d{2}/.test(today)) {
    throw new RangeError('Mês do limite (AAAA-MM) ou data de hoje (AAAA-MM-DD) fora do formato');
  }
  const invoiceMonth = new Map<string, YearMonth>();
  for (const invoice of input.invoices ?? []) {
    if (invoice.workspaceId === budget.workspaceId) invoiceMonth.set(invoice.id, invoice.month);
  }
  // Map, e não objeto: um id de categoria como `constructor` não pode cair no protótipo.
  const spentBy = new Map<CategoryId, Money>();
  const zero = Money.zero(currency);
  let spent = zero;
  for (const t of input.transactions) {
    if (t.kind !== 'expense' || t.workspaceId !== budget.workspaceId) continue;
    // Sem fatura conhecida (ainda não sincronizada, por exemplo), vale o mês da compra.
    const countsIn = (t.invoiceId && invoiceMonth.get(t.invoiceId)) || t.date.slice(0, 7);
    if (countsIn !== month) continue;
    spent = spent.add(t.amount);
    spentBy.set(t.categoryId, (spentBy.get(t.categoryId) ?? zero).add(t.amount));
  }
  const byCategory = Object.fromEntries(
    Object.entries(budget.byCategory).map(([categoryId, limit]) => [
      categoryId,
      limitStatus(spentBy.get(categoryId) ?? zero, limit, warningPercent),
    ]),
  );
  const total = budget.total && limitStatus(spent, budget.total, warningPercent);
  const daysInMonth = new Date(
    Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0),
  ).getUTCDate();
  const thisMonth = today.slice(0, 7);
  const daysLeft =
    thisMonth > month
      ? 0
      : thisMonth < month
        ? daysInMonth
        : Math.max(0, daysInMonth - Number(today.slice(8, 10)) + 1);
  const dailyAllowance =
    total &&
    Money.of(daysLeft > 0 ? Math.floor(total.remaining.amountMinor / daysLeft) : 0, currency);
  const spentByCategory = Object.fromEntries(spentBy);
  return { month, spent, spentByCategory, total, byCategory, daysLeft, dailyAllowance };
}
