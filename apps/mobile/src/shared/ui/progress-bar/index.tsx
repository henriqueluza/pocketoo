import { View } from 'react-native';
import { useTheme, type ThemeTokens } from '@/shared/ui/theme';

export interface ProgressBarProps {
  /** Fração usada: 0 é vazia, 1 é cheia. Acima de 1 a barra fica cheia. */
  readonly value: number;
  /** O que a barra mede, já traduzido; é o nome lido pelo leitor de tela. */
  readonly label: string;
  /** Cor da categoria. Sem ela, a barra é a geral, no acento. */
  readonly category?: keyof ThemeTokens['category'];
}

/** Barra de progresso (`.bar` de `docs/design/kit.css`). */
export function ProgressBar({ value, label, category }: ProgressBarProps) {
  const { tokens } = useTheme();
  const { color, height, radius } = tokens;
  // `value > 0` também zera NaN (0 de 0); Infinity (gasto sobre limite zero) enche a barra.
  const percent = value > 0 ? Math.round(Math.min(value, 1) * 100) : 0;
  const bar = { height: height.progressBar, borderRadius: radius.full };

  return (
    <View
      accessible
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      style={[bar, { backgroundColor: color.surface, overflow: 'hidden' }]}
    >
      <View
        testID="progress-fill"
        style={[
          bar,
          {
            width: `${percent}%`,
            backgroundColor: category ? tokens.category[category] : color.accent,
          },
        ]}
      />
    </View>
  );
}
