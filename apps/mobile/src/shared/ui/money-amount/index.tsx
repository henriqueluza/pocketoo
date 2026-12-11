import { formatMoney, type Money } from '@pocketoo/domain';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text } from 'react-native';
import { useCardVariant } from '@/shared/ui/card';
import { useTheme } from '@/shared/ui/theme';

// Com `pt-BR`, a vírgula separa os centavos em qualquer moeda.
const LOCALE = 'pt-BR';
const MILLION = 1_000_000;

export interface MoneyAmountProps {
  readonly amount: Money;
  /** `xl`: o valor principal da tela. `l`: valores secundários. */
  readonly size: 'xl' | 'l';
}

/** O valor falado: "menos 1.248 reais e 30 centavos". Fora do real, vale o texto formatado. */
export function spokenAmount(amount: Money, t: TFunction): string | undefined {
  if (amount.currency !== 'BRL') return undefined;
  const absolute = Math.abs(amount.amountMinor);
  const cents = absolute % 100;
  const reais = (absolute - cents) / 100;

  // Sem os plurais do i18next: no CLDR do português o zero é singular ("0 real").
  const reaisKey =
    reais === 1
      ? 'money.real'
      : reais >= MILLION && reais % MILLION === 0
        ? 'money.millions'
        : 'money.reais';
  const parts = [
    (reais > 0 || cents === 0) && t(reaisKey, { value: reais.toLocaleString(LOCALE) }),
    cents > 0 && t(cents === 1 ? 'money.centavo' : 'money.centavos', { value: cents }),
  ];
  const value = parts.filter(Boolean).join(t('money.and'));
  return amount.amountMinor < 0 ? t('money.negative', { value }) : value;
}

/**
 * Valor em dinheiro (`.xl` e `.lg` de `docs/design/kit.css`): centavos menores e apagados.
 * As cores acompanham o `Card` em volta. O leitor de tela ouve o valor em reais.
 */
export function MoneyAmount({ amount, size }: MoneyAmountProps) {
  const { t } = useTranslation();
  const { color, type } = useTheme().tokens;
  const paint = {
    default: { ink: color.text, cents: color.muted },
    soft: { ink: color.accentInk, cents: color.accentInk },
    highlight: { ink: color.bg, cents: color.onAccentMuted },
  }[useCardVariant()];
  const token = size === 'xl' ? type.amountXL : type.amountL;

  const text = formatMoney(amount, LOCALE);
  const comma = text.lastIndexOf(',');
  const cut = comma < 0 ? text.length : comma;

  return (
    <Text aria-label={spokenAmount(amount, t)} style={[token, styles[size], { color: paint.ink }]}>
      {text.slice(0, cut)}
      <Text style={[token.cents, { color: paint.cents }]}>{text.slice(cut)}</Text>
    </Text>
  );
}

// O respiro entre o rótulo e o valor, como no kit.
const styles = StyleSheet.create({ xl: { marginTop: 6 }, l: { marginTop: 4 } });
