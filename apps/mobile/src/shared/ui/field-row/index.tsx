import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface FieldRowProps {
  /** Texto já traduzido. */
  readonly label: string;
  /** Valor já formatado e traduzido. */
  readonly value: string;
  readonly onPress: () => void;
  /** Última linha do grupo: sem a linha de baixo. */
  readonly last?: boolean;
}

/**
 * Linha de campo com seta (`.fld` de `docs/design/kit.css`). A linha inteira é o botão, e o
 * leitor de tela ouve o rótulo e o valor juntos.
 */
export function FieldRow({ label, value, onPress, last = false }: FieldRowProps) {
  const { color, height, icon, type } = useTheme().tokens;
  const { altFontFamily: fontFamily, altWeight: fontWeight } = type.body;

  return (
    <Pressable
      role="button"
      aria-label={`${label}, ${value}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { minHeight: height.fieldRow, borderBottomColor: color.rule },
        last && styles.last,
        pressed && styles.pressed,
      ]}
    >
      <Text style={[type.body, styles.text, { fontFamily, fontWeight, color: color.muted }]}>
        {label}
      </Text>
      <View style={styles.value}>
        <Text style={[type.body, styles.text, styles.right, { color: color.text }]}>{value}</Text>
        <ChevronRight
          testID="field-arrow"
          size={icon.fieldArrow}
          strokeWidth={icon.strokeWidth}
          color={color.placeholder}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Com a fonte do sistema maior, rótulo e valor quebram e a linha cresce.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
    borderBottomWidth: 1,
  },
  last: { borderBottomWidth: 0 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  text: { flexShrink: 1 },
  right: { textAlign: 'right' },
  pressed: { opacity: 0.6 },
});
