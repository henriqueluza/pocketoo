import { describe, expect, it } from '@jest/globals';
import { limitStatus, Money } from '../index';

const brl = (cents: number) => Money.of(cents, 'BRL');
const summary = (spent: number, limit: number, percent?: number) => {
  const status = limitStatus(brl(spent), brl(limit), percent);
  return [status.state, status.remaining.amountMinor, status.exceeded.amountMinor];
};

describe('limitStatus', () => {
  it.each([
    ['sem gasto', 0, 10000, ['normal', 10000, 0]],
    ['79,99%', 7999, 10000, ['normal', 2001, 0]],
    ['80% exatos', 8000, 10000, ['near', 2000, 0]],
    ['um centavo antes do limite', 9999, 10000, ['near', 1, 0]],
    ['100%', 10000, 10000, ['at_limit', 0, 0]],
    ['100% + 1 centavo', 10001, 10000, ['over', 0, 1]],
    ['80% que não fecha em centavo: 26 de 33 = 78,8%', 26, 33, ['normal', 7, 0]],
    ['80% que não fecha em centavo: 27 de 33 = 81,8%', 27, 33, ['near', 6, 0]],
    ['limite zero sem gasto', 0, 0, ['at_limit', 0, 0]],
    ['limite zero com gasto', 1, 0, ['over', 0, 1]],
  ])('%s', (_name, spent, limit, expected) => {
    expect(summary(spent, limit)).toEqual(expected);
  });

  it('não erra a fronteira com valores no teto do inteiro seguro', () => {
    const limit = Number.MAX_SAFE_INTEGER - 91; // múltiplo de 100
    expect(summary((limit / 100) * 80 - 1, limit)[0]).toBe('normal');
    expect(summary((limit / 100) * 80, limit)[0]).toBe('near');
  });

  it('aceita outro percentual de aviso e recusa percentual ou limite inválido', () => {
    expect(summary(5000, 10000, 50)[0]).toBe('near');
    expect(summary(4999, 10000, 50)[0]).toBe('normal');
    expect(() => summary(1, 100, 80.5)).toThrow(RangeError);
    expect(() => summary(1, 100, 0)).toThrow(RangeError);
    expect(() => summary(1, -100)).toThrow(RangeError);
  });
});
