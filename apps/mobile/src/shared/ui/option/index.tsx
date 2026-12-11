import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Checkbox } from '@/shared/ui/checkbox';
import { useTheme } from '@/shared/ui/theme';

export interface OptionProps {
  /** Texto já traduzido. */
  readonly label: string;
  /** Subtítulo opcional, já traduzido. */
  readonly subtitle?: string;
  readonly selected: boolean;
  readonly onPress: () => void;
  /** `radio` (redonda, escolha única) ou `checkbox` (quadrada, várias). */
  readonly kind?: 'checkbox' | 'radio';
  readonly disabled?: boolean;
}

/**
 * Opção marcável (`.opt` de `docs/design/kit.css`). A linha inteira é o controle: papel, estado
 * e rótulo (com o subtítulo) são lidos juntos; a marca desenhada dentro não é lida de novo.
 */
export function Option({
  label,
  subtitle,
  selected,
  onPress,
  kind = 'checkbox',
  disabled = false,
}: OptionProps) {
  const { color, radius, type } = useTheme().tokens;
  const spoken = subtitle ? `${label}, ${subtitle}` : label;

  return (
    <Pressable
      role={kind}
      aria-label={spoken}
      aria-checked={selected}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderRadius: radius.option, borderColor: color.optionBorder },
        selected && { backgroundColor: color.accentSoft, borderColor: color.accent },
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Checkbox checked={selected} round={kind === 'radio'} />
      <View style={styles.text}>
        <Text style={[type.option, { color: color.text }]}>{label}</Text>
        {subtitle && (
          <Text style={[type.caption, styles.sub, { color: selected ? color.text : color.muted }]}>
            {subtitle}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    borderWidth: 1,
    padding: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  text: { flex: 1, flexShrink: 1 },
  sub: { marginTop: 2 },
  disabled: { opacity: 0.5 },
  pressed: { transform: [{ scale: 0.98 }] },
});
