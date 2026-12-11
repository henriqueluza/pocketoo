import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface NoteProps {
  /** Padrão, alerta (perto do limite), passou ou neutro. O texto diz o estado, não só a cor. */
  readonly tone?: 'default' | 'warn' | 'over' | 'neutral';
  /** Texto já traduzido. */
  readonly children: ReactNode;
  /** Imagem do mascote, entregue por quem usa. */
  readonly mascot?: ReactNode;
  /** Link abaixo do texto, já traduzido. */
  readonly link?: { readonly label: string; readonly onPress: () => void };
}

/** Aviso (`.note` de `docs/design/kit.css`). */
export function Note({ tone = 'default', children, mascot, link }: NoteProps) {
  const { color, radius, touchTarget, type } = useTheme().tokens;
  const paint = {
    default: { background: color.accentSoft, ink: color.accentInk },
    warn: { background: color.warnBg, ink: color.warnInk },
    over: { background: color.overBg, ink: color.overInk },
    neutral: { background: color.surface, ink: color.text },
  }[tone];

  return (
    <View
      testID="note"
      style={[styles.note, { backgroundColor: paint.background, borderRadius: radius.notice }]}
    >
      {mascot}
      <View style={styles.text}>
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
            <Text
              style={[
                type.bubble,
                { color: paint.ink, fontFamily: type.bubble.altFontFamily },
                { fontWeight: type.bubble.altWeight },
                styles.underline,
              ]}
            >
              {link.label}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  text: { flex: 1 },
  link: { alignSelf: 'flex-start', justifyContent: 'center' },
  underline: { textDecorationLine: 'underline' },
  pressed: { opacity: 0.6 },
});
