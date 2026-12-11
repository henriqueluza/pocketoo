import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface CheckboxProps {
  readonly checked: boolean;
  /** Redondo (`.cb.rd`) para escolha única; quadrado para várias. */
  readonly round?: boolean;
}

/**
 * Marca visual (`.cb` de `docs/design/kit.css`), 24 x 24. Só desenha: papel e estado ficam no
 * controle que a contém (ver `Option`), para o leitor de tela ouvir uma vez só.
 */
export function Checkbox({ checked, round = false }: CheckboxProps) {
  const { color, radius } = useTheme().tokens;
  return (
    <View
      testID="checkbox-box"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.box,
        { borderRadius: round ? radius.full : radius.checkbox },
        checked
          ? { backgroundColor: color.accent, borderColor: color.accent }
          : { borderColor: color.control },
      ]}
    >
      {checked && <View testID="checkbox-tick" style={[styles.tick, { borderColor: color.bg }]} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: 24, height: 24, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  // Check desenhado com duas bordas de um quadrado girado, sem depender de SVG.
  tick: {
    width: 6,
    height: 11,
    borderRightWidth: 2.5,
    borderBottomWidth: 2.5,
    transform: [{ rotate: '45deg' }, { translateY: -1 }],
  },
});
