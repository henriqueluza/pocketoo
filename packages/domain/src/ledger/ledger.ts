import type { IsoDate, Link, LinkId, TransactionId, WorkspaceId } from '../entities';
import { Money } from '../money';
import type { CurrencyCode } from '../money';

/** O par de espaços de um livro Pessoal↔Empresa e a moeda em que ele é mantido. */
export interface LedgerPair {
  readonly personalWorkspaceId: WorkspaceId;
  readonly businessWorkspaceId: WorkspaceId;
  readonly currency: CurrencyCode;
}

export type LedgerErrorCode =
  | 'invalid_amount'
  | 'outside_ledger'
  | 'link_has_settlements'
  | 'amount_below_settled'
  | 'nothing_to_settle'
  | 'contribution_requires_business_debt'
  | 'item_not_open'
  | 'exceeds_balance'
  | 'exceeds_selected_items';

/** Regra do livro violada. As mensagens não trazem valores: erro pode parar em log. */
export class LedgerError extends Error {
  constructor(
    readonly code: LedgerErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'LedgerError';
  }
}

/** Vínculo reembolsável ainda não acertado por inteiro. */
export interface OpenLedgerItem {
  readonly link: Link;
  /** Quanto falta acertar deste vínculo. */
  readonly open: Money;
}

export interface LedgerSummary {
  /** Positivo: a empresa te deve. Negativo: você deve à empresa. Soma dos itens em aberto. */
  readonly balance: Money;
  readonly openItems: readonly OpenLedgerItem[];
  /** Total já convertido em aporte. */
  readonly contributions: Money;
  /** Total de retiradas (pró-labore, distribuição); não entra no saldo. */
  readonly withdrawals: Money;
}

const isSettlement = (link: Link) =>
  link.kind === 'reimbursement' || link.kind === 'capital_contribution';

function linksOfPair(pair: LedgerPair, links: readonly Link[]): Link[] {
  const ends = [pair.personalWorkspaceId, pair.businessWorkspaceId];
  return links.filter(
    (link) =>
      link.fromWorkspaceId !== link.toWorkspaceId &&
      ends.includes(link.fromWorkspaceId) &&
      ends.includes(link.toWorkspaceId),
  );
}

function settledMinorByLink(links: readonly Link[]): Map<LinkId, number> {
  const settled = new Map<LinkId, number>();
  for (const link of links) {
    if (isSettlement(link) && link.settlesLinkId !== undefined) {
      const total = (settled.get(link.settlesLinkId) ?? 0) + link.amount.amountMinor;
      settled.set(link.settlesLinkId, total);
    }
  }
  return settled;
}

function sum(pair: LedgerPair, amounts: readonly Money[]): Money {
  return amounts.reduce((total, amount) => total.add(amount), Money.zero(pair.currency));
}

/** Valor de lançamento do livro: na moeda do livro e maior que zero. */
export function assertLedgerAmount(pair: LedgerPair, amount: Money): void {
  Money.zero(pair.currency).add(amount);
  if (amount.amountMinor <= 0) {
    throw new LedgerError('invalid_amount', 'O valor precisa ser maior que zero');
  }
}

/**
 * Lê o livro a partir dos vínculos. O saldo nunca é guardado: é sempre a soma dos itens em
 * aberto, com sinal positivo quando o Pessoal pagou pela Empresa. Vínculos de fora do par são
 * ignorados; vínculo em moeda diferente da do livro lança `CurrencyMismatchError`.
 */
export function summarizeLedger(pair: LedgerPair, links: readonly Link[]): LedgerSummary {
  const own = linksOfPair(pair, links);
  own.forEach((link) => Money.zero(pair.currency).add(link.amount));
  const settled = settledMinorByLink(own);
  const ofKind = (kind: Link['kind']) =>
    own.filter((link) => link.kind === kind).map((link) => link.amount);
  const openItems = own
    .filter((link) => link.kind === 'reimbursable')
    .map((link) => ({
      link,
      open: link.amount.subtract(Money.of(settled.get(link.id) ?? 0, pair.currency)),
    }))
    .filter((item) => item.open.amountMinor !== 0);
  const balance = openItems.reduce(
    (total, { link, open }) =>
      link.fromWorkspaceId === pair.personalWorkspaceId ? total.add(open) : total.subtract(open),
    Money.zero(pair.currency),
  );
  return {
    balance,
    openItems,
    contributions: sum(pair, ofKind('capital_contribution')),
    withdrawals: sum(pair, ofKind('withdrawal')),
  };
}

/** O que o livro precisa dos dados de um gasto para manter o vínculo dele. */
export interface LedgerExpense {
  readonly id: TransactionId;
  /** Espaço que teve o gasto. */
  readonly workspaceId: WorkspaceId;
  readonly amount: Money;
  readonly date: IsoDate;
}

export type LinkChange =
  | { readonly type: 'none' }
  | { readonly type: 'save'; readonly link: Link }
  | { readonly type: 'delete'; readonly linkId: LinkId };

function reimbursableOf(links: readonly Link[], transactionId: TransactionId): Link | undefined {
  return links.find((link) => link.kind === 'reimbursable' && link.transactionId === transactionId);
}

function removal(links: readonly Link[], existing: Link | undefined): LinkChange {
  if (existing === undefined) return { type: 'none' };
  if (settledMinorByLink(links).has(existing.id)) {
    throw new LedgerError('link_has_settlements', 'O vínculo deste gasto já tem acerto');
  }
  return { type: 'delete', linkId: existing.id };
}

/**
 * Vínculo que um gasto criado ou editado deve ter. `fundingWorkspaceId` é o espaço dono da conta
 * que pagou: se for o outro espaço do par, o gasto ganha (ou mantém, com valor e data atualizados)
 * um vínculo reembolsável; se for o mesmo espaço, o vínculo que existia é removido.
 * `newLinkId` só é usado quando o vínculo ainda não existe.
 */
export function expenseLinkChange(
  pair: LedgerPair,
  links: readonly Link[],
  expense: LedgerExpense,
  fundingWorkspaceId: WorkspaceId,
  newLinkId: LinkId,
): LinkChange {
  const ends = [pair.personalWorkspaceId, pair.businessWorkspaceId];
  if (!ends.includes(expense.workspaceId) || !ends.includes(fundingWorkspaceId)) {
    throw new LedgerError('outside_ledger', 'O gasto ou a conta não são dos espaços deste livro');
  }
  const existing = reimbursableOf(links, expense.id);
  if (fundingWorkspaceId === expense.workspaceId) return removal(links, existing);
  assertLedgerAmount(pair, expense.amount);
  const settledMinor = existing ? (settledMinorByLink(links).get(existing.id) ?? 0) : 0;
  if (settledMinor > 0 && existing?.fromWorkspaceId !== fundingWorkspaceId) {
    throw new LedgerError('link_has_settlements', 'O vínculo deste gasto já tem acerto');
  }
  if (expense.amount.amountMinor < settledMinor) {
    throw new LedgerError('amount_below_settled', 'O novo valor é menor que o já acertado');
  }
  return {
    type: 'save',
    link: {
      id: existing?.id ?? newLinkId,
      kind: 'reimbursable',
      fromWorkspaceId: fundingWorkspaceId,
      toWorkspaceId: expense.workspaceId,
      amount: expense.amount,
      date: expense.date,
      transactionId: expense.id,
    },
  };
}

/** Vínculo a remover quando o gasto original é excluído. */
export function expenseLinkRemoval(
  links: readonly Link[],
  transactionId: TransactionId,
): LinkChange {
  return removal(links, reimbursableOf(links, transactionId));
}
