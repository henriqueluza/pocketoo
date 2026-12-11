import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface PillProps {
  /** Aviso (perto ou no limite), passou ou neutra. */
  readonly tone: 'warn' | 'over' | 'neutral';
  /** Texto já traduzido, por exemplo "82%" ou "Passou". */
  readonly label: string;
}

/**
 * Pílula (`.pill` de `docs/design/kit.css`). O leitor de tela ouve o estado junto com o texto,
 * para o tom não depender da cor.
 */
export function Pill({ tone, label }: PillProps) {
  const { t } = useTranslation();
  const { color, radius, type } = useTheme().tokens;
  const paint = {
    warn: { background: color.warnBg, ink: color.warnInk },
    over: { background: color.overBg, ink: color.overInk },
    neutral: { background: color.surface, ink: color.muted },
  }[tone];

  // A linha em volta faz a pílula ter a largura do texto também dentro de uma coluna.
  return (
    <View style={styles.line}>
      <View style={[styles.pill, { borderRadius: radius.full, backgroundColor: paint.background }]}>
        <Text
          aria-label={tone === 'neutral' ? label : t(`pill.${tone}`, { label })}
          style={[type.pill, { color: paint.ink }]}
        >
          {label}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row' },
  // 3 + 16 de linha + 3: os 22 do kit, crescendo com a fonte do sistema.
  pill: { flexShrink: 1, paddingHorizontal: 8, paddingVertical: 3 },
});
