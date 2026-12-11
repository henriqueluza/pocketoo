import { View, type ViewProps } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface CardProps extends ViewProps {
  readonly variant?: 'default' | 'soft' | 'highlight';
}

/**
 * Cartão (`.card` de `docs/design/kit.css`): contorno, sem sombra. O texto dentro dele escolhe a
 * cor pelo fundo: `accentInk` no suave; `bg` e `onAccentMuted` no de destaque.
 */
export function Card({ variant = 'default', style, ...props }: CardProps) {
  const { color, card, radius } = useTheme().tokens;
  const paint = {
    default: { backgroundColor: color.bg, borderColor: color.border },
    soft: { backgroundColor: color.accentSoft, borderColor: color.accentSoft },
    highlight: { backgroundColor: color.accent, borderColor: color.accent },
  }[variant];
  return (
    <View
      {...props}
      style={[
        { borderWidth: card.borderWidth, borderRadius: radius.card, padding: card.padding },
        paint,
        style,
      ]}
    />
  );
}
