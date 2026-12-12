import { StyleSheet, Text, View } from 'react-native';
import { TextLink } from '@/shared/ui/button';
import { Mascote, type MascotName } from '@/shared/ui/mascot';
import { useTheme } from '@/shared/ui/theme';

export interface EmptyStateProps {
  /** Título curto, já traduzido (opcional). */
  readonly title?: string;
  /** Texto já traduzido que explica o vazio e o que fazer. */
  readonly message: string;
  /** Mascote de 96 no topo (opcional). */
  readonly mascot?: MascotName;
  /** Ação abaixo do texto, já traduzida. */
  readonly action?: { readonly label: string; readonly onPress: () => void };
}

/** Estado vazio: cartão tracejado (`.card.dash` de `docs/design/kit.css`). */
export function EmptyState({ title, message, mascot, action }: EmptyStateProps) {
  const { color, radius, card, type } = useTheme().tokens;
  return (
    <View
      testID="empty-state"
      style={[
        styles.box,
        { borderRadius: radius.card, padding: card.padding, borderColor: color.control },
      ]}
    >
      {mascot && <Mascote name={mascot} size={96} />}
      {title && (
        <Text role="heading" style={[type.section, styles.text, { color: color.text }]}>
          {title}
        </Text>
      )}
      <Text style={[type.support, styles.text, { color: color.muted }]}>{message}</Text>
      {action && <TextLink {...action} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', gap: 8, borderWidth: 1.5, borderStyle: 'dashed' },
  text: { textAlign: 'center' },
});
