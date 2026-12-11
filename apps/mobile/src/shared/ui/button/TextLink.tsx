import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface TextLinkProps {
  /** Texto já traduzido; é também o rótulo lido pelo leitor de tela. */
  readonly label: string;
  readonly onPress: () => void;
}

/** Link de texto na cor de acento (`.lnk` de `docs/design/kit.css`). */
export function TextLink({ label, onPress }: TextLinkProps) {
  const { color, touchTarget, type } = useTheme().tokens;
  const { altFontFamily: fontFamily, altWeight: fontWeight } = type.label;
  return (
    <Pressable
      role="link"
      aria-label={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.target,
        { minHeight: touchTarget, minWidth: touchTarget },
        pressed && styles.pressed,
      ]}
    >
      <Text style={[type.label, { fontFamily, fontWeight, color: color.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: { justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
