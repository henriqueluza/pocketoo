import { describe, expect, it } from '@jest/globals';
import { CurrencyMismatchError, Money, formatMoney } from '../index';

describe('Money', () => {
  it('guarda centavos inteiros e a moeda ISO 4217', () => {
    const money = Money.of(123456, 'BRL');

    expect(money.amountMinor).toBe(123456);
    expect(money.currency).toBe('BRL');
  });

  it.each([10.5, 0.1 + 0.2, Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_SAFE_INTEGER + 1])(
    'rejeita %p por não ser um inteiro seguro',
    (amount) => {
      expect(() => Money.of(amount, 'BRL')).toThrow(RangeError);
    },
  );

  it('rejeita número em texto vindo de fora do TypeScript', () => {
    expect(() => Money.of('100' as unknown as number, 'BRL')).toThrow(RangeError);
  });

  it.each(['', 'brl', 'R$', 'BR', 'REAL', 'BR1'])('rejeita a moeda %p', (currency) => {
    expect(() => Money.of(100, currency)).toThrow(RangeError);
  });

  it('não põe o valor na mensagem de erro', () => {
    expect(() => Money.of(1234.5, 'BRL')).toThrow(expect.not.stringContaining('1234'));
  });

  it('soma e subtrai na mesma moeda sem alterar os operandos', () => {
    const a = Money.of(1050, 'BRL');
    const b = Money.of(295, 'BRL');

    expect(a.add(b).amountMinor).toBe(1345);
    expect(a.subtract(b).amountMinor).toBe(755);
    expect(b.subtract(a).amountMinor).toBe(-755);
    expect(a.amountMinor).toBe(1050);
    expect(b.amountMinor).toBe(295);
  });

  it('não acumula erro de ponto flutuante ao somar centavos', () => {
    const total = [10, 20, 30].reduce(
      (sum, cents) => sum.add(Money.of(cents, 'BRL')),
      Money.zero('BRL'),
    );

    expect(total.equals(Money.of(60, 'BRL'))).toBe(true);
  });

  it('é imutável também em tempo de execução', () => {
    const money = Money.of(100, 'BRL');

    expect(() => Object.assign(money, { amountMinor: 999 })).toThrow(TypeError);
    expect(money.amountMinor).toBe(100);
  });

  it('recusa soma e subtração entre moedas diferentes', () => {
    const reais = Money.of(100, 'BRL');
    const dollars = Money.of(100, 'USD');

    expect(() => reais.add(dollars)).toThrow(CurrencyMismatchError);
    expect(() => reais.subtract(dollars)).toThrow(CurrencyMismatchError);
  });

  it('recusa resultado fora do limite de inteiro seguro', () => {
    const max = Money.of(Number.MAX_SAFE_INTEGER, 'BRL');

    expect(() => max.add(Money.of(1, 'BRL'))).toThrow(RangeError);
  });

  it('compara por valor e moeda, e trata zero negativo como zero', () => {
    expect(Money.of(100, 'BRL').equals(Money.of(100, 'BRL'))).toBe(true);
    expect(Money.of(100, 'BRL').equals(Money.of(100, 'USD'))).toBe(false);
    expect(Money.of(100, 'BRL').equals(Money.of(101, 'BRL'))).toBe(false);
    expect(Object.is(Money.of(-0, 'BRL').amountMinor, 0)).toBe(true);
  });
});

describe('formatMoney', () => {
  // O Intl separa o símbolo do número com espaço não separável (U+00A0).
  const nbsp = String.fromCharCode(0xa0);

  it('formata em pt-BR com a moeda do valor', () => {
    expect(formatMoney(Money.of(123456, 'BRL'), 'pt-BR')).toBe(`R$${nbsp}1.234,56`);
    expect(formatMoney(Money.of(5, 'BRL'), 'pt-BR')).toBe(`R$${nbsp}0,05`);
    expect(formatMoney(Money.of(-1990, 'BRL'), 'pt-BR')).toBe(`-R$${nbsp}19,90`);
    expect(formatMoney(Money.of(123456, 'USD'), 'pt-BR')).toBe(`US$${nbsp}1.234,56`);
  });

  it('não perde o último centavo em valores muito altos', () => {
    expect(formatMoney(Money.of(8000000000000001, 'BRL'), 'pt-BR')).toBe(
      `R$${nbsp}80.000.000.000.000,01`,
    );
    expect(formatMoney(Money.of(-Number.MAX_SAFE_INTEGER, 'BRL'), 'pt-BR')).toBe(
      `-R$${nbsp}90.071.992.547.409,91`,
    );
  });

  it('usa as casas decimais da moeda, não duas fixas', () => {
    expect(formatMoney(Money.of(1234, 'JPY'), 'pt-BR')).toBe(`JP¥${nbsp}1.234`);
    expect(formatMoney(Money.of(1234567, 'KWD'), 'pt-BR')).toBe(`KWD${nbsp}1.234,567`);
    expect(formatMoney(Money.of(-5, 'KWD'), 'pt-BR')).toBe(`-KWD${nbsp}0,005`);
  });

  it('lança RangeError quando o locale não é uma tag BCP 47 válida', () => {
    expect(() => formatMoney(Money.of(100, 'BRL'), 'pt_BR')).toThrow(RangeError);
  });
});
