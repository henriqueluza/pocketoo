import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface ButtonProps {
  /** Texto já traduzido; é também o rótulo lido pelo leitor de tela. */
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: 'primary' | 'outline' | 'danger';
  readonly size?: 'default' | 'small';
  readonly disabled?: boolean;
}

/** Botão do app (`.btn` de `docs/design/kit.css`). O pequeno ocupa só a largura do texto. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'default',
  disabled = false,
}: ButtonProps) {
  const { color, height, radius, touchTarget, type } = useTheme().tokens;
  const small = size === 'small';
  const visualHeight = small ? height.buttonSmall : height.button;
  const paint = {
    primary: { background: color.accent, border: color.accent, text: color.bg },
    outline: { background: 'transparent', border: color.accent, text: color.accent },
    danger: { background: color.danger, border: color.danger, text: color.bg },
    disabled: { background: color.surface, border: color.surface, text: color.placeholder },
  }[disabled ? 'disabled' : variant];

  return (
    <Pressable
      role="button"
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.target,
        { minHeight: Math.max(touchTarget, visualHeight) },
        small && styles.hug,
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.face,
          {
            minHeight: visualHeight,
            borderRadius: radius.full,
            backgroundColor: paint.background,
            borderColor: paint.border,
          },
        ]}
      >
        <Text style={[type.button, small && styles.smallText, styles.text, { color: paint.text }]}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { justifyContent: 'center', minWidth: 48 },
  hug: { alignSelf: 'flex-start' },
  face: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    paddingHorizontal: 19,
    paddingVertical: 8,
  },
  smallText: { fontSize: 15 },
  text: { textAlign: 'center' },
  pressed: { transform: [{ scale: 0.97 }] },
});
