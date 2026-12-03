import type { CreditCardAccount, Invoice, InvoiceId, Transaction, YearMonth } from '../entities';
import { Money } from '../money';

/** Total da fatura: soma dos gastos lançados nela (`invoiceId`). */
export function invoiceTotal(invoice: Invoice, transactions: readonly Transaction[]): Money {
  return transactions
    .filter((entry) => entry.kind === 'expense' && entry.invoiceId === invoice.id)
    .reduce((sum, entry) => sum.add(entry.amount), Money.zero(invoice.total.currency));
}

/** Limite usado: tudo o que está em faturas ainda não pagas do cartão, parcelas futuras inclusive. */
export function usedLimit(
  card: CreditCardAccount,
  invoices: readonly Invoice[],
  transactions: readonly Transaction[],
): Money {
  return invoices
    .filter((invoice) => invoice.accountId === card.id && invoice.status !== 'paid')
    .reduce(
      (sum, invoice) => sum.add(invoiceTotal(invoice, transactions)),
      Money.zero(card.limit.currency),
    );
}

/** Limite disponível; fica negativo quando o cartão estourou. */
export function availableLimit(
  card: CreditCardAccount,
  invoices: readonly Invoice[],
  transactions: readonly Transaction[],
): Money {
  return card.limit.subtract(usedLimit(card, invoices, transactions));
}

/** Parcelas que caem na fatura de um mês. */
export interface MonthlyInstallments {
  readonly month: YearMonth;
  readonly total: Money;
  readonly count: number;
}

/** Parcelas lançadas nas faturas de `fromMonth` em diante, somadas por mês, em ordem. */
export function upcomingInstallmentsByMonth(
  invoices: readonly Invoice[],
  transactions: readonly Transaction[],
  fromMonth: YearMonth,
): MonthlyInstallments[] {
  const monthOf = new Map<InvoiceId, YearMonth>(invoices.map(({ id, month }) => [id, month]));
  const byMonth = new Map<YearMonth, MonthlyInstallments>();
  for (const entry of transactions) {
    const month =
      entry.kind === 'expense' && entry.installment && entry.invoiceId !== undefined
        ? monthOf.get(entry.invoiceId)
        : undefined;
    if (month === undefined || month < fromMonth) continue;
    const current = byMonth.get(month);
    byMonth.set(month, {
      month,
      total: current ? current.total.add(entry.amount) : entry.amount,
      count: (current?.count ?? 0) + 1,
    });
  }
  return [...byMonth.values()].sort((a, b) => (a.month < b.month ? -1 : 1));
}
