import type {
  AccountId,
  IncomeTransaction,
  IsoDate,
  Link,
  LinkId,
  TransactionId,
} from '../entities';
import { Money } from '../money';
import { assertLedgerAmount, LedgerError, summarizeLedger } from './ledger';
import type { LedgerPair } from './ledger';

export interface SettlementRequest {
  /** `reimbursement`: o dinheiro foi devolvido. `capital_contribution`: virou aporte. */
  readonly kind: 'reimbursement' | 'capital_contribution';
  readonly date: IsoDate;
  /** Acerto parcial. Sem valor, acerta tudo o que está em aberto nos itens considerados. */
  readonly amount?: Money;
  /** Itens escolhidos. Sem a lista, abate dos mais antigos para os mais novos. */
  readonly itemIds?: readonly LinkId[];
  readonly newLinkId: () => LinkId;
}

/**
 * Gera os vínculos de um acerto (um por item abatido), sem gravar nada. Só se acerta a favor de
 * quem tem saldo a receber, e nunca mais do que o saldo nem do que os itens escolhidos comportam.
 */
export function settle(
  pair: LedgerPair,
  links: readonly Link[],
  request: SettlementRequest,
): Link[] {
  const { balance, openItems } = summarizeLedger(pair, links);
  if (request.amount) assertLedgerAmount(pair, request.amount);
  if (balance.amountMinor === 0) {
    throw new LedgerError('nothing_to_settle', 'Não há saldo a acertar');
  }
  const businessOwes = balance.amountMinor > 0;
  if (request.kind === 'capital_contribution' && !businessOwes) {
    throw new LedgerError(
      'contribution_requires_business_debt',
      'Só o que a empresa deve pode virar aporte',
    );
  }
  const creditor = businessOwes ? pair.personalWorkspaceId : pair.businessWorkspaceId;
  const debtor = businessOwes ? pair.businessWorkspaceId : pair.personalWorkspaceId;
  const chosen = request.itemIds && new Set(request.itemIds);
  const items = openItems
    .filter(({ link, open }) => link.fromWorkspaceId === creditor && open.amountMinor > 0)
    .filter(({ link }) => !chosen || chosen.has(link.id))
    .sort((a, b) => a.link.date.localeCompare(b.link.date) || a.link.id.localeCompare(b.link.id));
  if (chosen && (chosen.size === 0 || items.length !== chosen.size)) {
    throw new LedgerError('item_not_open', 'Algum item escolhido não está em aberto a receber');
  }
  const capacity = items.reduce((total, item) => total + item.open.amountMinor, 0);
  const owed = Math.abs(balance.amountMinor);
  let remaining = request.amount?.amountMinor ?? (chosen ? capacity : owed);
  if (remaining > owed) {
    throw new LedgerError('exceeds_balance', 'O acerto é maior que o saldo');
  }
  if (remaining > capacity) {
    throw new LedgerError('exceeds_selected_items', 'O acerto é maior que os itens escolhidos');
  }
  const isContribution = request.kind === 'capital_contribution';
  const settlements: Link[] = [];
  for (const { link, open } of items) {
    if (remaining === 0) break;
    const part = Math.min(open.amountMinor, remaining);
    remaining -= part;
    settlements.push({
      id: request.newLinkId(),
      kind: request.kind,
      // Devolução: o dinheiro sai de quem deve. Aporte: saiu do Pessoal a favor da Empresa.
      fromWorkspaceId: isContribution ? creditor : debtor,
      toWorkspaceId: isContribution ? debtor : creditor,
      amount: Money.of(part, pair.currency),
      date: request.date,
      settlesLinkId: link.id,
    });
  }
  return settlements;
}

export interface WithdrawalInput {
  readonly linkId: LinkId;
  readonly transactionId: TransactionId;
  readonly amount: Money;
  readonly date: IsoDate;
  /** Conta do espaço Pessoal que recebeu o dinheiro. */
  readonly personalAccountId: AccountId;
  readonly description?: string;
}

/** Retirada (pró-labore ou distribuição): não mexe no saldo e vira entrada no Pessoal. */
export function recordWithdrawal(
  pair: LedgerPair,
  input: WithdrawalInput,
): { link: Link; income: IncomeTransaction } {
  assertLedgerAmount(pair, input.amount);
  const { linkId, transactionId, amount, date } = input;
  return {
    link: {
      id: linkId,
      kind: 'withdrawal',
      fromWorkspaceId: pair.businessWorkspaceId,
      toWorkspaceId: pair.personalWorkspaceId,
      amount,
      date,
      transactionId,
    },
    income: {
      id: transactionId,
      kind: 'income',
      workspaceId: pair.personalWorkspaceId,
      amount,
      date,
      accountId: input.personalAccountId,
      ...(input.description === undefined ? {} : { description: input.description }),
      crossWorkspace: { fundingWorkspaceId: pair.businessWorkspaceId, linkId },
    },
  };
}
