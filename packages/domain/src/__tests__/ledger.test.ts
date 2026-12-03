import { describe, expect, it } from '@jest/globals';
import {
  CurrencyMismatchError,
  expenseLinkChange,
  expenseLinkRemoval,
  LedgerError,
  Money,
  summarizeLedger,
} from '../index';
import type { LedgerErrorCode, LedgerExpense, LedgerPair, Link, LinkChange } from '../index';

const P = 'w-pessoal';
const B = 'w-empresa';
const pair: LedgerPair = { personalWorkspaceId: P, businessWorkspaceId: B, currency: 'BRL' };
const brl = (cents: number) => Money.of(cents, 'BRL');

const expense = (id: string, workspaceId: string, cents: number): LedgerExpense => ({
  id,
  workspaceId,
  amount: brl(cents),
  date: '2026-12-03',
});

/** Vínculo reembolsável do gasto `id`, do espaço `to`, pago pelo espaço `from`. */
function reimbursable(id: string, from: string, to: string, cents: number): Link {
  const change = expenseLinkChange(pair, [], expense(`t-${id}`, to, cents), from, id);
  if (change.type !== 'save') throw new Error('esperava um vínculo');
  return change.link;
}

function settlement(id: string, target: Link, cents: number, kind: Link['kind']): Link {
  return {
    id,
    kind,
    fromWorkspaceId: target.toWorkspaceId,
    toWorkspaceId: target.fromWorkspaceId,
    amount: brl(cents),
    date: '2026-12-04',
    settlesLinkId: target.id,
  };
}

const balanceOf = (links: readonly Link[]) => summarizeLedger(pair, links).balance.amountMinor;

function expectLedgerError(action: () => unknown, code: LedgerErrorCode): void {
  expect(action).toThrow(LedgerError);
  expect(action).toThrow(expect.objectContaining({ code }));
}

describe('vínculo do gasto pago pelo outro espaço', () => {
  it('gasto da Empresa pago com conta Pessoal cria vínculo reembolsável e aumenta o saldo', () => {
    const change = expenseLinkChange(pair, [], expense('t-1', B, 10_050), P, 'l-1');

    expect(change).toEqual({
      type: 'save',
      link: {
        id: 'l-1',
        kind: 'reimbursable',
        fromWorkspaceId: P,
        toWorkspaceId: B,
        amount: brl(10_050),
        date: '2026-12-03',
        transactionId: 't-1',
      },
    });
    expect(balanceOf([reimbursable('l-1', P, B, 10_050)])).toBe(10_050);
  });

  it('gasto Pessoal pago com conta da Empresa diminui o saldo, até ficar negativo', () => {
    const links = [reimbursable('l-1', P, B, 10_000), reimbursable('l-2', B, P, 3_001)];
    expect(balanceOf(links)).toBe(6_999);
    expect(balanceOf([...links, reimbursable('l-3', B, P, 7_000)])).toBe(-1);
  });

  it('gasto pago com conta do próprio espaço não cria vínculo', () => {
    expect(expenseLinkChange(pair, [], expense('t-1', B, 500), B, 'l-1')).toEqual({ type: 'none' });
  });

  it('recusa valor zero, negativo, em outra moeda ou espaço de fora do livro', () => {
    for (const cents of [0, -1]) {
      expectLedgerError(
        () => expenseLinkChange(pair, [], expense('t-1', B, cents), P, 'l-1'),
        'invalid_amount',
      );
    }
    const inUsd = { ...expense('t-1', B, 100), amount: Money.of(100, 'USD') };
    expect(() => expenseLinkChange(pair, [], inUsd, P, 'l-1')).toThrow(CurrencyMismatchError);
    expectLedgerError(
      () => expenseLinkChange(pair, [], expense('t-1', B, 100), 'w-outro', 'l-1'),
      'outside_ledger',
    );
    expectLedgerError(
      () => expenseLinkChange(pair, [], expense('t-1', 'w-outro', 100), P, 'l-1'),
      'outside_ledger',
    );
  });
});

describe('leitura do livro', () => {
  it('livro vazio tem saldo, aportes e retiradas zerados na moeda do livro', () => {
    const summary = summarizeLedger(pair, []);
    expect(summary.balance).toEqual(brl(0));
    expect(summary.contributions).toEqual(brl(0));
    expect(summary.withdrawals).toEqual(brl(0));
    expect(summary.openItems).toEqual([]);
  });

  it('abate devolução e aporte do item, soma aportes e deixa a retirada fora do saldo', () => {
    const owed = reimbursable('l-1', P, B, 10_000);
    const links = [
      owed,
      settlement('l-2', owed, 2_500, 'reimbursement'),
      settlement('l-3', owed, 1_001, 'capital_contribution'),
      { ...settlement('l-4', owed, 50_000, 'withdrawal'), settlesLinkId: undefined },
    ];

    const summary = summarizeLedger(pair, links);

    expect(summary.balance).toEqual(brl(6_499));
    expect(summary.openItems).toEqual([{ link: owed, open: brl(6_499) }]);
    expect(summary.contributions).toEqual(brl(1_001));
    expect(summary.withdrawals).toEqual(brl(50_000));
  });

  it('item acertado por inteiro sai dos itens em aberto e o saldo zera', () => {
    const owed = reimbursable('l-1', P, B, 1);
    const summary = summarizeLedger(pair, [owed, settlement('l-2', owed, 1, 'reimbursement')]);
    expect(summary.balance).toEqual(brl(0));
    expect(summary.openItems).toEqual([]);
  });

  it('ignora vínculos de outros espaços e recusa vínculo em outra moeda', () => {
    const foreign: Link = { ...reimbursable('l-9', P, B, 900), toWorkspaceId: 'w-outro' };
    expect(balanceOf([reimbursable('l-1', P, B, 100), foreign])).toBe(100);

    const owed = reimbursable('l-2', P, B, 100);
    for (const link of [{ ...owed, id: 'l-3' }, settlement('l-3', owed, 100, 'reimbursement')]) {
      const inUsd = { ...link, amount: Money.of(100, 'USD') };
      expect(() => summarizeLedger(pair, [owed, inUsd])).toThrow(CurrencyMismatchError);
    }
  });

  it('propriedade: o saldo é sempre a soma dos itens em aberto, recalculada dos vínculos', () => {
    let seed = 20261203;
    const next = (max: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % max;
    };
    for (let run = 0; run < 200; run += 1) {
      const links: Link[] = [];
      let expected = 0;
      for (let step = 0; step < 30; step += 1) {
        const open = summarizeLedger(pair, links).openItems;
        const target = open[next(open.length + 1)];
        if (target === undefined) {
          const personalPaid = next(2) === 0;
          const cents = 1 + next(100_000);
          links.push(reimbursable(`l-${step}`, personalPaid ? P : B, personalPaid ? B : P, cents));
          expected += personalPaid ? cents : -cents;
        } else {
          const cents = 1 + next(target.open.amountMinor);
          const kind = next(2) === 0 ? 'reimbursement' : 'capital_contribution';
          links.push(settlement(`l-${step}`, target.link, cents, kind));
          expected += target.link.fromWorkspaceId === P ? -cents : cents;
        }
        const summary = summarizeLedger(pair, links);
        const fromOpenItems = summary.openItems.reduce(
          (total, item) =>
            total + (item.link.fromWorkspaceId === P ? 1 : -1) * item.open.amountMinor,
          0,
        );
        expect(summary.balance.amountMinor).toBe(fromOpenItems);
        expect(summary.balance.amountMinor).toBe(expected);
        // A ordem em que os vínculos chegam não muda o saldo.
        expect(balanceOf([...links].reverse())).toBe(expected);
      }
    }
  });
});

describe('editar ou excluir o gasto original', () => {
  const original = reimbursable('l-1', P, B, 10_000);
  const settled = [original, settlement('l-2', original, 4_000, 'reimbursement')];
  const edit = (links: readonly Link[], cents: number, funding = P): LinkChange =>
    expenseLinkChange(pair, links, expense('t-l-1', B, cents), funding, 'l-novo');

  it('editar o valor ou a data ajusta o mesmo vínculo e o saldo', () => {
    const change = edit([original], 12_345);
    expect(change).toEqual({ type: 'save', link: { ...original, amount: brl(12_345) } });
    expect(balanceOf(change.type === 'save' ? [change.link] : [])).toBe(12_345);
  });

  it('trocar para conta do próprio espaço ou excluir o gasto remove o vínculo', () => {
    expect(edit([original], 10_000, B)).toEqual({ type: 'delete', linkId: 'l-1' });
    expect(expenseLinkRemoval([original], 't-l-1')).toEqual({ type: 'delete', linkId: 'l-1' });
    expect(expenseLinkRemoval([original], 't-sem-vinculo')).toEqual({ type: 'none' });
  });

  it('com acerto feito, aceita valor até o já acertado e recusa abaixo dele', () => {
    const lowered = { type: 'save', link: { ...original, amount: brl(4_000) } };
    expect(edit(settled, 4_000)).toEqual(lowered);
    expect(balanceOf([lowered.link, ...settled.slice(1)])).toBe(0);
    expectLedgerError(() => edit(settled, 3_999), 'amount_below_settled');
  });

  it('com acerto feito, recusa remover o vínculo ou inverter quem pagou', () => {
    expectLedgerError(() => edit(settled, 10_000, B), 'link_has_settlements');
    expectLedgerError(() => expenseLinkRemoval(settled, 't-l-1'), 'link_has_settlements');
    const inverted = () =>
      expenseLinkChange(pair, settled, expense('t-l-1', P, 10_000), B, 'l-novo');
    expectLedgerError(inverted, 'link_has_settlements');
  });
});
