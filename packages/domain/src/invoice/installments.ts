import type { DebtInstallment, IsoDate, YearMonth } from '../entities';
import { Money } from '../money';
import { dateInMonth, parseIsoDate, shiftYearMonth } from './calendar';
import { invoiceMonthFor, type CardCycle } from './cycle';

/** Teto de parcelas aceito (40 anos de parcelas mensais). */
export const MAX_INSTALLMENTS = 480;

/**
 * Divide `total` em `count` parcelas que somam exatamente o total.
 * As parcelas são iguais; os centavos que sobram da divisão vão todos na primeira.
 */
export function splitInstallments(total: Money, count: number): Money[] {
  if (!Number.isInteger(count) || count < 1 || count > MAX_INSTALLMENTS) {
    throw new RangeError(`Número de parcelas inválido; use um inteiro de 1 a ${MAX_INSTALLMENTS}.`);
  }
  if (total.amountMinor < count) {
    throw new RangeError('Valor insuficiente: cada parcela precisa de ao menos um centavo.');
  }
  const base = Math.floor(total.amountMinor / count);
  const remainder = total.amountMinor - base * count;
  return Array.from({ length: count }, (_, index) =>
    Money.of(index === 0 ? base + remainder : base, total.currency),
  );
}

/** Parcela `number` de `of`, com valor e data. */
export interface PlannedInstallment {
  readonly number: number;
  readonly of: number;
  readonly amount: Money;
  readonly date: IsoDate;
}

/**
 * Parcelas mensais a partir de `firstDate`, sempre no mesmo dia do mês;
 * em mês que não tem esse dia, no último dia do mês.
 */
export function planInstallments(
  total: Money,
  count: number,
  firstDate: IsoDate,
): PlannedInstallment[] {
  const { month, day } = parseIsoDate(firstDate);
  return splitInstallments(total, count).map((amount, index) => ({
    number: index + 1,
    of: count,
    amount,
    date: dateInMonth(shiftYearMonth(month, index), day),
  }));
}

/** Parcela de compra no cartão, com a fatura em que cai. */
export interface CardInstallment extends PlannedInstallment {
  readonly invoiceMonth: YearMonth;
}

/** Parcelas de uma compra no cartão: a primeira na fatura da compra, as demais uma por fatura seguinte. */
export function planCardPurchase(
  card: CardCycle,
  total: Money,
  count: number,
  purchaseDate: IsoDate,
): CardInstallment[] {
  const firstInvoice = invoiceMonthFor(card, purchaseDate);
  return planInstallments(total, count, purchaseDate).map((installment, index) => ({
    ...installment,
    invoiceMonth: shiftYearMonth(firstInvoice, index),
  }));
}

/** Cronograma de um empréstimo ou dívida, com as mesmas regras de divisão e de datas. */
export function planDebtSchedule(
  total: Money,
  count: number,
  firstDueDate: IsoDate,
): DebtInstallment[] {
  return planInstallments(total, count, firstDueDate).map(({ date, amount }) => ({
    dueDate: date,
    amount,
  }));
}
