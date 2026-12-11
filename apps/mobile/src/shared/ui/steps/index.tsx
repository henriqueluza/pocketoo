import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface StepsProps {
  /** Passo atual, de 1 a `total`. Fora disso o valor é limitado ao intervalo. */
  readonly current: number;
  readonly total: number;
}

/** Passos de progresso (`.steps` de `docs/design/kit.css`), lidos como "Passo X de Y". */
export function Steps({ current, total }: StepsProps) {
  const { t } = useTranslation();
  const { color, height, radius } = useTheme().tokens;
  const count = Math.max(0, Math.floor(total));
  const at = Math.min(Math.max(Math.floor(current), count > 0 ? 1 : 0), count);

  return (
    <View
      accessible
      role="progressbar"
      aria-label={t('steps.label', { current: at, total: count })}
      aria-valuemin={0}
      aria-valuemax={count}
      aria-valuenow={at}
      style={styles.row}
    >
      {Array.from({ length: count }, (_, index) => (
        <View
          key={index}
          testID={index < at ? 'step-on' : 'step-off'}
          style={{
            flex: 1,
            height: height.quizStep,
            borderRadius: radius.full,
            backgroundColor: index < at ? color.accent : color.barNeutral,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, paddingHorizontal: 12 },
});
