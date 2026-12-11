import { createContext, useContext } from 'react';
import { View, type ViewProps } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface CardProps extends ViewProps {
  readonly variant?: 'default' | 'soft' | 'highlight';
}

const CardVariantContext = createContext<NonNullable<CardProps['variant']>>('default');

/** A variante do cartão em volta (`default` fora de um), para o conteúdo escolher as cores. */
export const useCardVariant = () => useContext(CardVariantContext);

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
    <CardVariantContext.Provider value={variant}>
      <View
        {...props}
        style={[
          { borderWidth: card.borderWidth, borderRadius: radius.card, padding: card.padding },
          paint,
          style,
        ]}
      />
    </CardVariantContext.Provider>
  );
}
