import { StyleSheet, Text, View } from 'react-native';
import { TextLink } from '@/shared/ui/button';
import { useTheme } from '@/shared/ui/theme';

export interface SectionTitleProps {
  /** Texto já traduzido. */
  readonly title: string;
  /** Link à direita, já traduzido. */
  readonly link?: { readonly label: string; readonly onPress: () => void };
}

/** Título de seção (`.sec` de `docs/design/kit.css`). */
export function SectionTitle({ title, link }: SectionTitleProps) {
  const { color, type } = useTheme().tokens;

  // O alvo de 48 do link já deixa o respiro de baixo; sem link, o respiro é a margem do kit.
  return (
    <View testID="section-title" style={[styles.row, !link && styles.plain]}>
      <Text role="heading" style={[type.section, styles.title, { color: color.text }]}>
        {title}
      </Text>
      {link && <TextLink {...link} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  plain: { marginBottom: 12 },
  title: { flex: 1 },
});
