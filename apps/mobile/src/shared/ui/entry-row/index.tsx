import { formatMoney, type Money } from '@pocketoo/domain';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { CategoryTile } from '@/shared/ui/category-tile';
import { spokenAmount } from '@/shared/ui/money-amount';
import { useTheme, type ThemeTokens } from '@/shared/ui/theme';

const LOCALE = 'pt-BR';

export interface EntryRowProps {
  /** Descrição do lançamento, já traduzida. */
  readonly name: string;
  /** Nome da categoria, já traduzido; o quadrado mostra a inicial. */
  readonly categoryName: string;
  readonly category: keyof ThemeTokens['category'];
  /** Segunda linha (data, cartão), já traduzida. */
  readonly subtitle?: string;
  readonly amount: Money;
  /** Entrada: valor em `positive` e com "+". */
  readonly income?: boolean;
  readonly compact?: boolean;
}

/**
 * Linha de lançamento (`.row` de `docs/design/kit.css`), normal (56) ou compacta (50). O leitor
 * de tela ouve a linha inteira, com o valor por extenso em reais.
 */
export function EntryRow({
  name,
  categoryName,
  category,
  subtitle,
  amount,
  income = false,
  compact = false,
}: EntryRowProps) {
  const { t } = useTranslation();
  const { color, height, type } = useTheme().tokens;

  const text = formatMoney(amount, LOCALE);
  const value = spokenAmount(amount, t) ?? text;
  const key = `entryRow.${income ? 'income' : 'expense'}${subtitle ? '' : 'NoSubtitle'}`;

  return (
    <View
      accessible
      aria-label={t(key, { name, subtitle, value })}
      style={[styles.row, { minHeight: compact ? height.entryRowCompact : height.entryRow }]}
    >
      <CategoryTile name={categoryName} category={category} size={compact ? 'small' : 'default'} />
      <View style={styles.text}>
        <Text numberOfLines={2} style={[type.body, { color: color.text }]}>
          {name}
        </Text>
        {subtitle && (
          <Text style={[type.caption, styles.subtitle, { color: color.muted }]}>{subtitle}</Text>
        )}
      </View>
      <Text style={[type.body, styles.value, { color: income ? color.positive : color.text }]}>
        {income ? `+${text}` : text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1, minWidth: 0 },
  subtitle: { marginTop: 4 },
  value: { flexShrink: 0, textAlign: 'right' },
});
