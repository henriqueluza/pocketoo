import { describe, expect, it } from '@jest/globals';
import { Money } from '../index';
import type { Account, Budget, Debt, Link, Transaction } from '../index';

const brl = (cents: number) => Money.of(cents, 'BRL');
const base = { workspaceId: 'w-empresa', date: '2026-12-03', accountId: 'a-conta' };

const link: Link = {
  id: 'l-1',
  kind: 'reimbursable',
  fromWorkspaceId: 'w-pessoal',
  toWorkspaceId: 'w-empresa',
  amount: brl(30000),
  date: '2026-12-03',
  transactionId: 't-gasto',
};
const transactions: Transaction[] = [
  {
    ...base,
    id: 't-gasto',
    kind: 'expense',
    amount: brl(30000),
    categoryId: 'c-buffet',
    projectId: 'p-casamento',
    crossWorkspace: { fundingWorkspaceId: link.fromWorkspaceId, linkId: link.id },
  },
  {
    ...base,
    id: 't-parcela',
    kind: 'expense',
    amount: brl(10000),
    categoryId: 'c-buffet',
    installment: { number: 1, of: 3, groupId: 'g-1' },
    invoiceId: 'i-2026-12',
  },
  { ...base, id: 't-entrada', kind: 'income', amount: brl(90000), recurringId: 'r-1' },
  {
    ...base,
    id: 't-transferencia',
    kind: 'transfer',
    amount: brl(5000),
    destinationAccountId: 'a-reserva',
  },
];

/** Só compila se `kind` separar as variantes; um `kind` novo quebra o `never`. */
function describeTransaction(transaction: Transaction): string {
  switch (transaction.kind) {
    case 'expense':
      return transaction.installment
        ? `parcela ${transaction.installment.number}/${transaction.installment.of}`
        : `gasto em ${transaction.categoryId}`;
    case 'income':
      return 'entrada';
    case 'transfer':
      return `transferência para ${transaction.destinationAccountId}`;
    default:
      return transaction satisfies never;
  }
}

describe('entidades', () => {
  it('lançamento cobre gasto, parcela, entrada, transferência e vínculo entre espaços', () => {
    expect(transactions.map(describeTransaction)).toEqual([
      'gasto em c-buffet',
      'parcela 1/3',
      'entrada',
      'transferência para a-reserva',
    ]);
    expect(transactions[0]?.crossWorkspace?.linkId).toBe(link.id);
  });

  it('só a conta de cartão tem fechamento, vencimento e limite', () => {
    const accounts: Account[] = [
      { id: 'a-carteira', workspaceId: 'w-pessoal', type: 'wallet', name: 'Carteira' },
      {
        id: 'a-cartao',
        workspaceId: 'w-pessoal',
        type: 'credit_card',
        name: 'Cartão',
        closingDay: 25,
        dueDay: 5,
        limit: brl(500000),
      },
    ];

    const limits = accounts.map((account) =>
      account.type === 'credit_card' ? account.limit.amountMinor : null,
    );

    expect(limits).toEqual([null, 500000]);
  });

  it('limites e dívidas guardam os valores em Money', () => {
    const budget: Budget = {
      id: '2026-12',
      workspaceId: 'w-pessoal',
      total: brl(300000),
      byCategory: { 'c-mercado': brl(80000) },
    };
    const debt: Debt = {
      id: 'd-1',
      workspaceId: 'w-pessoal',
      name: 'Empréstimo',
      principal: brl(100000),
      schedule: [
        { dueDate: '2026-12-10', amount: brl(50000), paidOn: '2026-12-09' },
        { dueDate: '2027-01-10', amount: brl(50000) },
      ],
    };
    const scheduled = debt.schedule.reduce((sum, part) => sum.add(part.amount), Money.zero('BRL'));

    expect(scheduled.equals(debt.principal)).toBe(true);
    expect(budget.byCategory['c-mercado']?.amountMinor).toBe(80000);
  });
});
