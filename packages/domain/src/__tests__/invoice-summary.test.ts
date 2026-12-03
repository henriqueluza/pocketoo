import { describe, expect, it } from '@jest/globals';
import {
  CurrencyMismatchError,
  Money,
  availableLimit,
  invoiceTotal,
  planCardPurchase,
  upcomingInstallmentsByMonth,
  usedLimit,
} from '../index';
import type { CreditCardAccount, Invoice, Transaction } from '../index';

const brl = (amountMinor: number): Money => Money.of(amountMinor, 'BRL');

describe('resumo a partir dos lançamentos', () => {
  const card: CreditCardAccount = {
    id: 'card',
    workspaceId: 'ws',
    name: 'Cartão',
    type: 'credit_card',
    closingDay: 10,
    dueDay: 17,
    limit: brl(500000),
  };
  const invoice = (month: string, status: Invoice['status'] = 'open', accountId = 'card') => ({
    id: `${accountId}-${month}`,
    workspaceId: 'ws',
    accountId,
    month,
    total: brl(0),
    status,
  });
  const expense = (id: string, amount: Money, invoiceId: string, number?: number): Transaction => ({
    id,
    workspaceId: 'ws',
    kind: 'expense',
    amount,
    date: '2026-12-05',
    accountId: 'card',
    categoryId: 'cat',
    invoiceId,
    ...(number === undefined ? {} : { installment: { number, of: 3, groupId: 'g' } }),
  });
  const invoices = [
    invoice('2026-11', 'paid'),
    invoice('2026-12', 'closed'),
    invoice('2027-01'),
    invoice('2027-02'),
    invoice('2026-12', 'open', 'outro'),
  ];
  const transactions: Transaction[] = [
    ...planCardPurchase(card, brl(10000), 3, '2026-12-05').map((item) =>
      expense(`p${item.number}`, item.amount, `card-${item.invoiceMonth}`, item.number),
    ),
    expense('avulso', brl(5000), 'card-2026-12'),
    expense('pago', brl(20000), 'card-2026-11'),
    expense('outro', brl(7700), 'outro-2026-12', 1),
    { ...expense('entrada', brl(900), 'x'), kind: 'income', accountId: 'conta' } as Transaction,
  ];

  it('soma o total da fatura só com os gastos lançados nela', () => {
    expect(invoiceTotal(invoice('2026-12'), transactions)).toEqual(brl(3334 + 5000));
    expect(invoiceTotal(invoice('2027-03'), transactions)).toEqual(brl(0));
  });

  it('calcula o limite usado com as faturas não pagas do cartão, parcelas futuras inclusive', () => {
    expect(usedLimit(card, invoices, transactions)).toEqual(brl(15000));
    expect(availableLimit(card, invoices, transactions)).toEqual(brl(485000));
    expect(availableLimit({ ...card, limit: brl(10000) }, invoices, transactions)).toEqual(
      brl(-5000),
    );
  });

  it('agrupa as próximas parcelas por mês, em ordem, a partir do mês pedido', () => {
    expect(upcomingInstallmentsByMonth(invoices, [...transactions].reverse(), '2026-12')).toEqual([
      { month: '2026-12', total: brl(3334 + 7700), count: 2 },
      { month: '2027-01', total: brl(3333), count: 1 },
      { month: '2027-02', total: brl(3333), count: 1 },
    ]);
    const ownInvoices = invoices.filter((item) => item.accountId === card.id);
    expect(
      upcomingInstallmentsByMonth(ownInvoices, transactions, '2027-01').map((item) => item.month),
    ).toEqual(['2027-01', '2027-02']);
  });

  it('devolve zero sem lançamentos e recusa somar moedas diferentes', () => {
    const inUsd = [expense('usd', Money.of(100, 'USD'), 'card-2027-01', 1)];

    expect(usedLimit(card, invoices, [])).toEqual(brl(0));
    expect(upcomingInstallmentsByMonth(invoices, [], '2026-12')).toEqual([]);
    expect(() => usedLimit(card, invoices, inUsd)).toThrow(CurrencyMismatchError);
    expect(() =>
      upcomingInstallmentsByMonth(invoices, [...transactions, ...inUsd], '2027-01'),
    ).toThrow(CurrencyMismatchError);
  });
});
