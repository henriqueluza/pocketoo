import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface ChipProps {
  /** Texto já traduzido; é também o rótulo lido pelo leitor de tela. */
  readonly label: string;
  readonly selected: boolean;
  readonly onPress: () => void;
}

// `.chip`: 36 de altura visual; o alvo de toque cresce até `touchTarget` sem mudar o desenho.
const HEIGHT = 36;

/** Chip de escolha (`.chip` de `docs/design/kit.css`): `surface` desmarcado, `accent` marcado. */
export function Chip({ label, selected, onPress }: ChipProps) {
  const { color, radius, touchTarget, type } = useTheme().tokens;
  const { altFontFamily: fontFamily, altWeight: fontWeight } = type.label;

  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-pressed={selected}
      onPress={onPress}
      hitSlop={{ top: (touchTarget - HEIGHT) / 2, bottom: (touchTarget - HEIGHT) / 2 }}
      style={({ pressed }) => [
        styles.chip,
        {
          borderRadius: radius.full,
          backgroundColor: selected ? color.accent : color.surface,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text
        style={[type.label, { fontFamily, fontWeight, color: selected ? color.bg : color.muted }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: HEIGHT,
    minWidth: 48,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
