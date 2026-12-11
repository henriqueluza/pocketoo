import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface MascotBubbleProps {
  /** Padrão, aviso (perto do limite) ou passou. O texto da fala diz o estado, não só a cor. */
  readonly tone?: 'default' | 'warn' | 'over';
  /** Fala já traduzida; o trecho em destaque vai em `BubbleHighlight`. */
  readonly children: ReactNode;
  /** Imagem do mascote, entregue por quem usa. */
  readonly mascot?: ReactNode;
  /** Link abaixo da fala, já traduzido. */
  readonly link?: { readonly label: string; readonly onPress: () => void };
}

function useStrong() {
  const { altFontFamily: fontFamily, altWeight: fontWeight } = useTheme().tokens.type.bubble;
  return { fontFamily, fontWeight };
}

/** Trecho em destaque dentro da fala do balão. */
export function BubbleHighlight({ children }: { readonly children?: ReactNode }) {
  return <Text style={useStrong()}>{children}</Text>;
}

/** Balão do mascote (`.bub` de `docs/design/kit.css`). */
export function MascotBubble({ tone = 'default', children, mascot, link }: MascotBubbleProps) {
  const { color, radius, touchTarget, type } = useTheme().tokens;
  const strong = useStrong();
  const paint = {
    default: { background: color.accentSoft, ink: color.accentInk },
    warn: { background: color.warnBg, ink: color.warnInk },
    over: { background: color.overBg, ink: color.overInk },
  }[tone];

  return (
    <View style={styles.row}>
      {mascot}
      <View
        testID="mascot-bubble"
        style={[
          styles.bubble,
          link && styles.withLink,
          {
            backgroundColor: paint.background,
            borderRadius: radius.bubble,
            borderBottomLeftRadius: radius.bubbleTail,
          },
        ]}
      >
        <Text style={[type.bubble, { color: paint.ink }]}>{children}</Text>
        {link && (
          <Pressable
            role="link"
            aria-label={link.label}
            onPress={link.onPress}
            style={({ pressed }) => [
              styles.link,
              { minHeight: touchTarget, minWidth: touchTarget },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[type.bubble, strong, styles.underline, { color: paint.ink }]}>
              {link.label}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  bubble: { flex: 1, paddingTop: 13, paddingHorizontal: 16, paddingBottom: 14 },
  // O alvo de 48 do link já deixa o respiro de baixo.
  withLink: { paddingBottom: 1 },
  link: { alignSelf: 'flex-start', justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
  pressed: { opacity: 0.6 },
});
