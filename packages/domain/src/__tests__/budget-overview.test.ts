import { describe, expect, it } from '@jest/globals';
import { budgetOverview, Money } from '../index';
import type { Budget, Invoice, Transaction } from '../index';

const brl = (cents: number) => Money.of(cents, 'BRL');

describe('budgetOverview', () => {
  const base = { workspaceId: 'w-1', accountId: 'a-1', date: '2026-12-10' };
  const invoices: Invoice[] = [
    {
      id: 'i-dez',
      workspaceId: 'w-1',
      accountId: 'a-cartao',
      month: '2026-12',
      total: brl(0),
      status: 'open',
    },
    {
      id: 'i-jan',
      workspaceId: 'w-1',
      accountId: 'a-cartao',
      month: '2027-01',
      total: brl(0),
      status: 'open',
    },
  ];
  const parcel = { of: 2, groupId: 'g-1' };
  const transactions: Transaction[] = [
    { ...base, id: 't-1', kind: 'expense', amount: brl(8000), categoryId: 'c-mercado' },
    { ...base, id: 't-2', kind: 'expense', amount: brl(500), categoryId: 'c-lazer' },
    { ...base, id: 't-3', kind: 'income', amount: brl(90000) },
    { ...base, id: 't-4', kind: 'transfer', amount: brl(70000), destinationAccountId: 'a-2' },
    {
      ...base,
      id: 't-5',
      kind: 'expense',
      amount: brl(4000),
      categoryId: 'c-mercado',
      date: '2026-11-30',
    },
    {
      ...base,
      id: 't-6',
      kind: 'expense',
      amount: brl(3000),
      categoryId: 'c-mercado',
      workspaceId: 'w-2',
    },
    // Compra parcelada em novembro: a parcela 1 cai na fatura de dezembro, a 2 na de janeiro.
    {
      ...base,
      id: 't-7',
      kind: 'expense',
      amount: brl(1500),
      categoryId: 'c-lazer',
      date: '2026-11-28',
      invoiceId: 'i-dez',
      installment: { ...parcel, number: 1 },
    },
    {
      ...base,
      id: 't-8',
      kind: 'expense',
      amount: brl(1500),
      categoryId: 'c-lazer',
      date: '2026-12-28',
      invoiceId: 'i-jan',
      installment: { ...parcel, number: 2 },
    },
  ];
  const budget: Budget = {
    id: '2026-12',
    workspaceId: 'w-1',
    total: brl(20000),
    byCategory: { 'c-mercado': brl(10000), 'c-casa': brl(5000) },
  };
  const overview = (changes: Partial<Parameters<typeof budgetOverview>[0]> = {}) =>
    budgetOverview({
      budget,
      transactions,
      invoices,
      currency: 'BRL',
      today: '2026-12-22',
      ...changes,
    });

  it('soma só os gastos do mês: entrada, transferência, outro mês e outro espaço ficam fora', () => {
    const result = overview();
    expect(result.spent.amountMinor).toBe(10000);
    expect(result.spentByCategory['c-mercado']?.amountMinor).toBe(8000);
  });

  it('conta a parcela no mês da fatura, não no da compra', () => {
    expect(overview().spentByCategory['c-lazer']?.amountMinor).toBe(2000);
    const january = overview({ budget: { ...budget, id: '2027-01' } });
    expect(january.spent.amountMinor).toBe(1500);
  });

  it('dá o estado de cada categoria com limite; categoria sem limite não tem estado', () => {
    const { byCategory } = overview();
    expect(byCategory['c-mercado']?.state).toBe('near');
    expect(byCategory['c-casa']).toMatchObject({
      state: 'normal',
      spent: brl(0),
      remaining: brl(5000),
    });
    expect(byCategory['c-lazer']).toBeUndefined();
  });

  it('ainda pode gastar, dias que faltam (contando hoje) e valor por dia', () => {
    const result = overview();
    expect(result.total).toMatchObject({
      state: 'normal',
      remaining: brl(10000),
      exceeded: brl(0),
    });
    expect(result.daysLeft).toBe(10);
    expect(result.dailyAllowance).toEqual(brl(1000));
    expect(overview({ today: '2026-12-31' })).toMatchObject({
      daysLeft: 1,
      dailyAllowance: brl(10000),
    });
    expect(overview({ today: '2026-11-15' }).daysLeft).toBe(31);
    expect(overview({ today: '2027-01-01' })).toMatchObject({
      daysLeft: 0,
      dailyAllowance: brl(0),
    });
    expect(overview({ budget: { ...budget, id: '2028-02' }, today: '2028-02-01' }).daysLeft).toBe(
      29,
    );
  });

  it('acima do limite total: ainda pode gastar fica em zero e o excedente é informado', () => {
    const result = overview({ budget: { ...budget, total: brl(9000) } });
    expect(result.total).toMatchObject({ state: 'over', remaining: brl(0), exceeded: brl(1000) });
    expect(result.dailyAllowance).toEqual(brl(0));
  });

  it('sem limite total não há estado total nem valor por dia', () => {
    const result = overview({ budget: { id: '2026-12', workspaceId: 'w-1', byCategory: {} } });
    expect(result).toMatchObject({ total: undefined, dailyAllowance: undefined, byCategory: {} });
    expect(result.spent.amountMinor).toBe(10000);
  });

  it('aguenta id de categoria igual a nome do protótipo e ignora fatura de outro espaço', () => {
    const odd: Transaction = {
      ...base,
      id: 't-9',
      kind: 'expense',
      amount: brl(100),
      categoryId: 'constructor',
    };
    const foreign: Invoice = { ...invoices[1]!, id: 'i-dez', workspaceId: 'w-2' };
    const result = overview({
      budget: { ...budget, byCategory: { constructor: brl(100), toString: brl(50) } },
      transactions: [...transactions, odd],
      invoices: [...invoices, foreign],
    });
    expect(result.byCategory['constructor']?.state).toBe('at_limit');
    expect(result.byCategory['toString']?.state).toBe('normal');
    expect(result.spent.amountMinor).toBe(10100);
  });

  it('usa o percentual de aviso informado e recusa mês ou data fora do formato', () => {
    expect(overview({ warningPercent: 81 }).byCategory['c-mercado']?.state).toBe('normal');
    expect(() => overview({ budget: { ...budget, id: '2026-13' } })).toThrow(RangeError);
    expect(() => overview({ budget: { ...budget, id: '2026-1' } })).toThrow(RangeError);
    expect(() => overview({ today: '22/12/2026' })).toThrow(RangeError);
  });
});
