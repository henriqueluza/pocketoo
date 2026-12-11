import { Money } from '../money';

export type LimitState = 'normal' | 'near' | 'at_limit' | 'over';
export const DEFAULT_WARNING_PERCENT = 80;

export interface LimitStatus {
  readonly state: LimitState;
  readonly limit: Money;
  readonly spent: Money;
  /** Quanto ainda cabe no limite; nunca abaixo de zero. */
  readonly remaining: Money;
  /** Quanto passou do limite; zero enquanto não passou. */
  readonly exceeded: Money;
}

/**
 * Estado de um gasto contra um limite. A fronteira do aviso é calculada só com inteiros:
 * `near` quando `gasto × 100 ≥ limite × percentual`, sem ponto flutuante nem estouro.
 * Limite zero: `at_limit` sem gasto e `over` com qualquer gasto.
 */
export function limitStatus(
  spent: Money,
  limit: Money,
  warningPercent = DEFAULT_WARNING_PERCENT,
): LimitStatus {
  if (limit.amountMinor < 0) throw new RangeError('O limite não pode ser negativo');
  if (!Number.isInteger(warningPercent) || warningPercent < 1 || warningPercent > 100) {
    throw new RangeError('O percentual de aviso é um inteiro de 1 a 100');
  }
  const zero = Money.zero(limit.currency);
  const left = limit.subtract(spent).amountMinor;
  const rest = limit.amountMinor % 100;
  const warnAt =
    ((limit.amountMinor - rest) / 100) * warningPercent + Math.ceil((rest * warningPercent) / 100);
  const state: LimitState =
    left < 0 ? 'over' : left === 0 ? 'at_limit' : spent.amountMinor >= warnAt ? 'near' : 'normal';
  return {
    state,
    limit,
    spent,
    remaining: left > 0 ? Money.of(Math.min(left, limit.amountMinor), limit.currency) : zero,
    exceeded: left < 0 ? Money.of(-left, limit.currency) : zero,
  };
}
