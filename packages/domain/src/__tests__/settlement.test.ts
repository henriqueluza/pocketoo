import { describe, expect, it } from '@jest/globals';
import {
  CurrencyMismatchError,
  expenseLinkChange,
  LedgerError,
  Money,
  recordWithdrawal,
  settle,
  summarizeLedger,
} from '../index';
import type { LedgerErrorCode, LedgerPair, Link, SettlementRequest } from '../index';

const P = 'w-pessoal';
const B = 'w-empresa';
const pair: LedgerPair = { personalWorkspaceId: P, businessWorkspaceId: B, currency: 'BRL' };
const brl = (cents: number) => Money.of(cents, 'BRL');

/** Vínculo reembolsável de um gasto do espaço `to` pago pelo espaço `from`. */
function reimbursable(id: string, from: string, to: string, cents: number, date: string): Link {
  const expense = { id: `t-${id}`, workspaceId: to, amount: brl(cents), date };
  const change = expenseLinkChange(pair, [], expense, from, id);
  if (change.type !== 'save') throw new Error('esperava um vínculo');
  return change.link;
}

function ids(prefix: string): () => string {
  let count = 0;
  return () => `${prefix}-${(count += 1)}`;
}

const request = (overrides: Partial<SettlementRequest> = {}): SettlementRequest => ({
  kind: 'reimbursement',
  date: '2026-12-10',
  newLinkId: ids('s'),
  ...overrides,
});

const read = (links: readonly Link[]) => summarizeLedger(pair, links);
const openOf = (links: readonly Link[]) =>
  read(links).openItems.map((item) => [item.link.id, item.open.amountMinor]);

function expectLedgerError(action: () => unknown, code: LedgerErrorCode): void {
  expect(action).toThrow(LedgerError);
  expect(action).toThrow(expect.objectContaining({ code }));
}

// A empresa deve 150,00 em dois gastos pagos pelo Pessoal; o mais novo vem antes de propósito.
const older = reimbursable('l-a', P, B, 10_000, '2026-12-01');
const newer = reimbursable('l-b', P, B, 5_000, '2026-12-02');
const owed = [newer, older];

describe('devolução, aporte e retirada', () => {
  it('devolução total zera o saldo, com o dinheiro saindo da Empresa para o Pessoal', () => {
    const settlements = settle(pair, owed, request());

    expect(settlements).toEqual([
      {
        id: 's-1',
        kind: 'reimbursement',
        fromWorkspaceId: B,
        toWorkspaceId: P,
        amount: brl(10_000),
        date: '2026-12-10',
        settlesLinkId: 'l-a',
      },
      { ...settlements[0], id: 's-2', amount: brl(5_000), settlesLinkId: 'l-b' },
    ]);
    const after = read([...owed, ...settlements]);
    expect(after.balance).toEqual(brl(0));
    expect(after.openItems).toEqual([]);
    expect(after.contributions).toEqual(brl(0));
  });

  it('converter em aporte reduz o saldo e soma em aportes', () => {
    const settlements = settle(
      pair,
      owed,
      request({ kind: 'capital_contribution', amount: brl(4_001) }),
    );

    expect(settlements).toMatchObject([
      { kind: 'capital_contribution', fromWorkspaceId: P, toWorkspaceId: B, settlesLinkId: 'l-a' },
    ]);
    const after = read([...owed, ...settlements]);
    expect(after.balance).toEqual(brl(10_999));
    expect(after.contributions).toEqual(brl(4_001));
  });

  it('retirada não altera o saldo e aparece como entrada no Pessoal', () => {
    const { link, income } = recordWithdrawal(pair, {
      linkId: 'l-w',
      transactionId: 't-w',
      amount: brl(300_000),
      date: '2026-12-05',
      personalAccountId: 'a-pessoal',
      description: 'Pró-labore',
    });

    expect(link).toMatchObject({ kind: 'withdrawal', fromWorkspaceId: B, toWorkspaceId: P });
    expect(income).toEqual({
      id: 't-w',
      kind: 'income',
      workspaceId: P,
      amount: brl(300_000),
      date: '2026-12-05',
      accountId: 'a-pessoal',
      description: 'Pró-labore',
      crossWorkspace: { fundingWorkspaceId: B, linkId: 'l-w' },
    });
    const after = read([...owed, link]);
    expect(after.balance).toEqual(brl(15_000));
    expect(after.withdrawals).toEqual(brl(300_000));
  });

  it('retirada recusa valor zero, negativo ou em outra moeda', () => {
    const input = {
      linkId: 'l-w',
      transactionId: 't-w',
      date: '2026-12-05',
      personalAccountId: 'a',
    };
    for (const cents of [0, -1]) {
      const action = () => recordWithdrawal(pair, { ...input, amount: brl(cents) });
      expectLedgerError(action, 'invalid_amount');
    }
    const inUsd = { ...input, amount: Money.of(100, 'USD') };
    expect(() => recordWithdrawal(pair, inUsd)).toThrow(CurrencyMismatchError);
  });

  it('quando é você quem deve, a devolução sai do Pessoal e não há aporte', () => {
    const youOwe = [reimbursable('l-c', B, P, 2_000, '2026-12-01')];
    const settlements = settle(pair, youOwe, request({ amount: brl(1_999) }));

    expect(settlements).toMatchObject([{ fromWorkspaceId: P, toWorkspaceId: B }]);
    expect(read([...youOwe, ...settlements]).balance).toEqual(brl(-1));
    expectLedgerError(
      () => settle(pair, youOwe, request({ kind: 'capital_contribution' })),
      'contribution_requires_business_debt',
    );
  });
});

describe('acerto parcial e de itens escolhidos', () => {
  it('acerto parcial abate dos itens mais antigos e deixa o resto em aberto', () => {
    const after = [...owed, ...settle(pair, owed, request({ amount: brl(10_001) }))];

    expect(read(after).balance).toEqual(brl(4_999));
    expect(openOf(after)).toEqual([['l-b', 4_999]]);
  });

  it('acerto de itens escolhidos abate só esses itens, por inteiro ou em parte', () => {
    const whole = settle(pair, owed, request({ itemIds: ['l-b'] }));
    expect(openOf([...owed, ...whole])).toEqual([['l-a', 10_000]]);

    const part = settle(pair, owed, request({ itemIds: ['l-b'], amount: brl(1) }));
    expect(openOf([...owed, ...part])).toEqual([
      ['l-b', 4_999],
      ['l-a', 10_000],
    ]);
  });

  it('não acerta mais do que o saldo nem mais do que os itens escolhidos comportam', () => {
    const over = () => settle(pair, owed, request({ amount: brl(15_001) }));
    expectLedgerError(over, 'exceeds_balance');
    const overItem = () => settle(pair, owed, request({ itemIds: ['l-b'], amount: brl(5_001) }));
    expectLedgerError(overItem, 'exceeds_selected_items');
    // Um gasto pessoal pago pela Empresa baixa o saldo para 120,00: os dois itens somam mais.
    const netted = [...owed, reimbursable('l-c', B, P, 3_000, '2026-12-03')];
    const overNet = () => settle(pair, netted, request({ itemIds: ['l-a', 'l-b'] }));
    expectLedgerError(overNet, 'exceeds_balance');
    expect(read([...netted, ...settle(pair, netted, request())]).balance).toEqual(brl(0));
  });

  it('recusa saldo zerado, valor inválido, outra moeda e item que não está a receber', () => {
    expectLedgerError(() => settle(pair, [], request()), 'nothing_to_settle');
    const paid = [...owed, ...settle(pair, owed, request())];
    expectLedgerError(() => settle(pair, paid, request({ amount: brl(1) })), 'nothing_to_settle');
    for (const cents of [0, -1]) {
      const action = () => settle(pair, owed, request({ amount: brl(cents) }));
      expectLedgerError(action, 'invalid_amount');
    }
    const inUsd = () => settle(pair, owed, request({ amount: Money.of(1, 'USD') }));
    expect(inUsd).toThrow(CurrencyMismatchError);
    // `paid.slice(0, 3)`: l-a já acertado por inteiro, l-b em aberto.
    for (const itemIds of [[], ['l-inexistente'], ['l-a', 'l-b'], ['s-1']]) {
      const action = () => settle(pair, paid.slice(0, 3), request({ itemIds }));
      expectLedgerError(action, 'item_not_open');
    }
  });

  it('propriedade: depois de qualquer sequência de gastos e acertos o saldo é a soma dos itens em aberto', () => {
    let seed = 28;
    const next = (max: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % max;
    };
    const newLinkId = ids('p');
    for (let run = 0; run < 100; run += 1) {
      let links: Link[] = [];
      let expected = 0;
      for (let step = 0; step < 25; step += 1) {
        if (expected === 0 || next(3) === 0) {
          const personalPaid = next(2) === 0;
          const cents = 1 + next(50_000);
          const [from, to] = personalPaid ? [P, B] : [B, P];
          links.push(reimbursable(newLinkId(), from, to, cents, `2026-12-${10 + next(9)}`));
          expected += personalPaid ? cents : -cents;
        } else {
          const cents = 1 + next(Math.abs(expected));
          const kind = expected > 0 && next(2) === 0 ? 'capital_contribution' : 'reimbursement';
          const settlements = settle(pair, links, request({ kind, amount: brl(cents), newLinkId }));
          links = [...links, ...settlements];
          expected += expected > 0 ? -cents : cents;
        }
        const { balance, openItems } = read(links);
        const fromOpenItems = openItems.reduce(
          (total, item) =>
            total + (item.link.fromWorkspaceId === P ? 1 : -1) * item.open.amountMinor,
          0,
        );
        expect(balance.amountMinor).toBe(expected);
        expect(balance.amountMinor).toBe(fromOpenItems);
        expect(openItems.every((item) => item.open.amountMinor > 0)).toBe(true);
      }
    }
  });
});
