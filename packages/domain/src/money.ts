/** Código de moeda ISO 4217 em maiúsculas, por exemplo `BRL`. */
export type CurrencyCode = string;

const ISO_4217_FORMAT = /^[A-Z]{3}$/;

export class CurrencyMismatchError extends Error {
  constructor(left: CurrencyCode, right: CurrencyCode) {
    super(`Operação entre moedas diferentes: ${left} e ${right}`);
    this.name = 'CurrencyMismatchError';
  }
}

/** Valor em dinheiro: unidades menores inteiras (centavos) mais a moeda. Imutável. */
export class Money {
  private constructor(
    readonly amountMinor: number,
    readonly currency: CurrencyCode,
  ) {
    Object.freeze(this);
  }

  static of(amountMinor: number, currency: CurrencyCode): Money {
    // As mensagens não trazem o valor: erro pode parar em log, e valor financeiro não.
    if (!Number.isSafeInteger(amountMinor)) {
      throw new RangeError('Money exige um número inteiro de centavos dentro do limite seguro');
    }
    if (typeof currency !== 'string' || !ISO_4217_FORMAT.test(currency)) {
      throw new RangeError('Money exige um código de moeda ISO 4217 com três letras maiúsculas');
    }
    return new Money(amountMinor === 0 ? 0 : amountMinor, currency);
  }

  static zero(currency: CurrencyCode): Money {
    return Money.of(0, currency);
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.of(this.amountMinor + other.amountMinor, this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.of(this.amountMinor - other.amountMinor, this.currency);
  }

  equals(other: Money): boolean {
    return this.amountMinor === other.amountMinor && this.currency === other.currency;
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new CurrencyMismatchError(this.currency, other.currency);
    }
  }
}

/**
 * Formata o valor para exibição com a moeda do próprio valor.
 * As casas decimais vêm do `Intl` (2 para BRL, 0 para JPY), nunca de uma constante.
 * O valor vai ao `Intl` como texto decimal exato: dividir por 100 em ponto flutuante
 * erra o último centavo em valores muito altos.
 * @throws {RangeError} quando `locale` não é uma tag BCP 47 válida (por exemplo `pt_BR`).
 */
export function formatMoney(money: Money, locale: string): string {
  const formatter = new Intl.NumberFormat(locale, { style: 'currency', currency: money.currency });
  const fractionDigits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  const digits = String(Math.abs(money.amountMinor)).padStart(fractionDigits + 1, '0');
  const cut = digits.length - fractionDigits;
  const sign = money.amountMinor < 0 ? '-' : '';
  const fraction = fractionDigits > 0 ? `.${digits.slice(cut)}` : '';
  return formatter.format(`${sign}${digits.slice(0, cut)}${fraction}` as `${number}`);
}
