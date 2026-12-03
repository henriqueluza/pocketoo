import type { CreditCardAccount, IsoDate, YearMonth } from '../entities';
import type { Clock } from '../ports';
import { dateInMonth, localIsoDate, parseIsoDate, shiftYearMonth } from './calendar';

/** O que o ciclo de fatura precisa saber do cartão. */
export type CardCycle = Pick<CreditCardAccount, 'closingDay' | 'dueDay'>;

/**
 * Dia em que fecha a fatura de `month` (a fatura leva o mês em que fecha).
 * Fechamento em dia que o mês não tem cai no último dia do mês.
 */
export function closingDateOf(card: CardCycle, month: YearMonth): IsoDate {
  return dateInMonth(month, card.closingDay);
}

/** Fatura de uma compra: até o dia de fechamento (inclusive), a do mês; depois, a seguinte. */
export function invoiceMonthFor(card: CardCycle, purchaseDate: IsoDate): YearMonth {
  const { month } = parseIsoDate(purchaseDate);
  return purchaseDate <= closingDateOf(card, month) ? month : shiftYearMonth(month, 1);
}

/** Vencimento da fatura de `month`: a primeira ocorrência do dia de vencimento depois do fechamento. */
export function dueDateOf(card: CardCycle, month: YearMonth): IsoDate {
  const sameMonth = dateInMonth(month, card.dueDay);
  return sameMonth > closingDateOf(card, month)
    ? sameMonth
    : dateInMonth(shiftYearMonth(month, 1), card.dueDay);
}

/** Fatura que está recebendo compras agora. */
export function currentInvoiceMonth(card: CardCycle, clock: Clock): YearMonth {
  return invoiceMonthFor(card, localIsoDate(clock.now()));
}
