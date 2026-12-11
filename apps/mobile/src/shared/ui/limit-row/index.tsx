import { formatMoney, type Money } from '@pocketoo/domain';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { CategoryTile } from '@/shared/ui/category-tile';
import { spokenAmount } from '@/shared/ui/money-amount';
import { Pill, type PillProps } from '@/shared/ui/pill';
import { ProgressBar } from '@/shared/ui/progress-bar';
import { useTheme, type ThemeTokens } from '@/shared/ui/theme';

const LOCALE = 'pt-BR';

export interface LimitRowProps {
  /** Nome da categoria, já traduzido. */
  readonly name: string;
  readonly category: keyof ThemeTokens['category'];
  readonly spent: Money;
  readonly limit: Money;
  /** Estado do limite (perto, passou). Sem ela, a linha não tem pílula. */
  readonly pill?: PillProps;
}

/** Texto lido de um valor; fora do real, o texto formatado. */
function spoken(amount: Money, t: Parameters<typeof spokenAmount>[1]): string {
  return spokenAmount(amount, t) ?? formatMoney(amount, LOCALE);
}

/**
 * Linha de limite (`.lim` de `docs/design/kit.css`): quadrado, nome, pílula opcional, gasto e
 * limite, e a barra na cor da categoria. O leitor de tela ouve a linha inteira de uma vez, com
 * os valores por extenso e o estado da pílula.
 */
export function LimitRow({ name, category, spent, limit, pill }: LimitRowProps) {
  const { t } = useTranslation();
  const { color, height, type } = useTheme().tokens;
  const { altFontFamily: mutedFont } = type.body;

  const base = t('limitRow.label', { name, spent: spoken(spent, t), limit: spoken(limit, t) });
  const state =
    pill && pill.tone !== 'neutral' ? t(`pill.${pill.tone}`, { label: pill.label }) : pill?.label;
  const label = state ? `${base}, ${state}` : base;
  // Limite zero: nada a medir, a barra cheia mostra que já passou.
  const ratio =
    limit.amountMinor > 0 ? spent.amountMinor / limit.amountMinor : spent.amountMinor > 0 ? 1 : 0;

  return (
    <View accessible aria-label={label} style={[styles.row, { minHeight: height.limitRow }]}>
      <View style={styles.line}>
        <CategoryTile name={name} category={category} />
        <View style={styles.name}>
          <Text numberOfLines={2} style={[type.body, { color: color.text }]}>
            {name}
          </Text>
          {pill && (
            // A linha já fala o estado da pílula no próprio rótulo.
            <View aria-hidden importantForAccessibility="no-hide-descendants">
              <Pill {...pill} />
            </View>
          )}
        </View>
        <Text
          style={[
            type.label,
            styles.values,
            {
              color: color.text,
              fontFamily: type.body.fontFamily,
              fontWeight: type.body.fontWeight,
            },
          ]}
        >
          {formatMoney(spent, LOCALE)}
          <Text style={{ color: color.muted, fontFamily: mutedFont, fontWeight: '500' }}>
            {` / ${formatMoney(limit, LOCALE)}`}
          </Text>
        </Text>
      </View>
      <View style={styles.bar}>
        <ProgressBar value={ratio} label={name} category={category} />
      </View>
    </View>
  );
}

// 10 de respiro em cima; a barra alinha com o nome (40 do quadrado + 12 de vão).
const styles = StyleSheet.create({
  row: { paddingTop: 10, justifyContent: 'flex-start' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  name: { flex: 1, flexShrink: 1 },
  values: { flexShrink: 0, textAlign: 'right' },
  bar: { marginTop: 8, marginLeft: 52 },
});
