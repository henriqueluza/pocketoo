import { describe, expect, it } from '@jest/globals';
import {
  FixedClock,
  Money,
  closingDateOf,
  currentInvoiceMonth,
  dueDateOf,
  invoiceMonthFor,
  planCardPurchase,
  planDebtSchedule,
  planInstallments,
  splitInstallments,
} from '../index';
import type { Debt } from '../index';

const brl = (amountMinor: number): Money => Money.of(amountMinor, 'BRL');
const cycle = (closingDay: number, dueDay = 5) => ({ closingDay, dueDay });

describe('ciclo de fatura', () => {
  it.each([
    [10, '2026-06-10', '2026-06'], // no dia do fechamento ainda entra
    [10, '2026-06-11', '2026-07'],
    [25, '2026-01-31', '2026-02'], // virada de mês
    [10, '2026-12-10', '2026-12'],
    [10, '2026-12-11', '2027-01'], // virada de ano
    [31, '2026-02-28', '2026-02'], // fechamento no último dia de fevereiro
    [31, '2028-02-29', '2028-02'],
    [30, '2026-04-30', '2026-04'],
    [30, '2026-01-31', '2026-02'],
    [29, '2026-02-28', '2026-02'],
    [29, '2028-02-29', '2028-02'],
    [28, '2028-02-29', '2028-03'],
  ])('fechamento dia %i: compra em %s cai na fatura %s', (closingDay, date, month) => {
    expect(invoiceMonthFor(cycle(closingDay), date)).toBe(month);
  });

  it.each([
    [29, '2026-02', '2026-02-28'],
    [29, '2028-02', '2028-02-29'],
    [30, '2028-02', '2028-02-29'],
    [31, '2100-02', '2100-02-28'], // 2100 não é bissexto
    [31, '2000-02', '2000-02-29'], // 2000 é
    [31, '2026-04', '2026-04-30'],
    [31, '2026-12', '2026-12-31'],
  ])('fechamento dia %i em %s cai em %s', (closingDay, month, expected) => {
    expect(closingDateOf(cycle(closingDay), month)).toBe(expected);
  });

  it.each([
    [10, 17, '2026-12', '2026-12-17'], // vence no mesmo mês em que fecha
    [25, 5, '2026-12', '2027-01-05'], // vence no mês seguinte, com virada de ano
    [10, 10, '2026-06', '2026-07-10'],
    [28, 30, '2026-02', '2026-03-30'], // dia 30 não existe em fevereiro: não vence no dia em que fecha
    [31, 31, '2026-01', '2026-02-28'],
  ])('fecha dia %i, vence dia %i: fatura %s vence em %s', (closingDay, dueDay, month, expected) => {
    expect(dueDateOf(cycle(closingDay, dueDay), month)).toBe(expected);
  });

  it('usa o relógio injetado para saber a fatura aberta', () => {
    const clock = new FixedClock(new Date(2026, 11, 31, 23, 59));
    expect(currentInvoiceMonth(cycle(31), clock)).toBe('2026-12');
    clock.set(new Date(2027, 0, 1, 0, 0));
    expect(currentInvoiceMonth(cycle(31), clock)).toBe('2027-01');
    expect(currentInvoiceMonth(cycle(10), new FixedClock(new Date(2026, 11, 11)))).toBe('2027-01');
  });

  it.each(['2026-02-30', '2026-13-01', '2026-1-05', '26-01-05', '2026-01-05T10:00', ''])(
    'rejeita a data %p',
    (date) => {
      expect(() => invoiceMonthFor(cycle(10), date)).toThrow(RangeError);
    },
  );

  it.each([0, 32, 10.5, Number.NaN])('rejeita o dia de fechamento %p', (closingDay) => {
    expect(() => invoiceMonthFor(cycle(closingDay), '2026-06-10')).toThrow(RangeError);
    expect(() => closingDateOf(cycle(10), '2026-6')).toThrow(RangeError);
  });
});

describe('parcelas', () => {
  it('põe os centavos que sobram na primeira parcela', () => {
    expect(splitInstallments(brl(10000), 3).map((part) => part.amountMinor)).toEqual([
      3334, 3333, 3333,
    ]);
    expect(splitInstallments(brl(1011), 12)[0]?.amountMinor).toBe(84 + 3);
    expect(splitInstallments(brl(999), 1)).toEqual([brl(999)]);
  });

  it('soma exatamente o total para qualquer valor e número de parcelas (propriedade)', () => {
    let seed = 20261203;
    const next = (max: number): number => {
      seed = (seed * 48271) % 2147483647; // Lehmer: o produto cabe em inteiro seguro
      return seed % max;
    };
    for (let run = 0; run < 3000; run += 1) {
      const count = 1 + next(48);
      const total = [
        count + next(5000), // valores pequenos, com resto frequente
        count + next(2_000_000_000),
        Number.MAX_SAFE_INTEGER - next(5000), // o maior valor que `Money` aceita
      ][run % 3] as number;
      const parts = splitInstallments(brl(total), count).map((part) => part.amountMinor);
      const base = Math.floor(total / count);

      expect(parts).toHaveLength(count);
      expect(parts.reduce((sum, part) => sum + part, 0)).toBe(total);
      expect(parts.slice(1).every((part) => part === base)).toBe(true);
      expect(parts[0]).toBe(base + (total % count));
    }
  });

  it.each([0, -1, 1.5, 481, Number.NaN])('rejeita %p parcelas', (count) => {
    expect(() => splitInstallments(brl(100000), count)).toThrow(RangeError);
  });

  it('rejeita valor que não dá um centavo por parcela', () => {
    expect(() => splitInstallments(brl(2), 3)).toThrow(RangeError);
    expect(() => splitInstallments(brl(-300), 3)).toThrow(RangeError);
  });

  it('gera uma parcela por mês no mesmo dia, ajustando meses curtos e a virada de ano', () => {
    const plan = planInstallments(brl(40000), 4, '2027-11-30');
    expect(plan.map((item) => item.date)).toEqual([
      '2027-11-30',
      '2027-12-30',
      '2028-01-30',
      '2028-02-29',
    ]);
    expect(plan.map((item) => [item.number, item.of])).toEqual([1, 2, 3, 4].map((n) => [n, 4]));
    expect(planInstallments(brl(300), 3, '2026-01-31').map((item) => item.date)).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
    ]);
  });

  it('põe cada parcela do cartão em uma fatura, mesmo quando a data encosta no fechamento', () => {
    // Compra em 31/01 depois do fechamento (dia 30): a 2ª parcela é datada em 28/02, dia em que
    // a fatura de fevereiro fecha, e ainda assim vai para a fatura de março.
    const plan = planCardPurchase(cycle(30), brl(10000), 3, '2026-01-31');
    expect(plan.map((item) => item.invoiceMonth)).toEqual(['2026-02', '2026-03', '2026-04']);
    expect(plan.map((item) => item.amount.amountMinor)).toEqual([3334, 3333, 3333]);
    expect(
      planCardPurchase(cycle(10), brl(500), 2, '2026-12-05').map((item) => item.invoiceMonth),
    ).toEqual(['2026-12', '2027-01']);
  });

  it('serve a empréstimos e dívidas: o cronograma fecha com o principal', () => {
    const principal = brl(100000);
    const debt: Debt = {
      id: 'debt',
      workspaceId: 'ws',
      name: 'Empréstimo',
      principal,
      schedule: planDebtSchedule(principal, 7, '2026-12-31'),
    };
    const paid = debt.schedule.reduce((sum, item) => sum.add(item.amount), Money.zero('BRL'));

    expect(paid.equals(principal)).toBe(true);
    expect(debt.schedule[0]).toEqual({ dueDate: '2026-12-31', amount: brl(14290) });
    expect(debt.schedule.map((item) => item.dueDate).slice(1, 3)).toEqual([
      '2027-01-31',
      '2027-02-28',
    ]);
  });
});
