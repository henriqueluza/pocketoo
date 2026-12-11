import { ChevronLeft, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

const LEADING = {
  back: { Icon: ChevronLeft, label: 'header.back' },
  close: { Icon: X, label: 'header.close' },
} as const;

export interface HeaderProps {
  /** Texto já traduzido. */
  readonly title: string;
  /** Botão à esquerda: voltar ou fechar. */
  readonly leading?: { readonly kind: keyof typeof LEADING; readonly onPress: () => void };
  /** Ação em texto à direita, já traduzida. */
  readonly action?: { readonly label: string; readonly onPress: () => void };
}

/** Cabeçalho de tela (`.hd` de `docs/design/kit.css`), com a altura do alvo de toque. */
export function Header({ title, leading, action }: HeaderProps) {
  const { t } = useTranslation();
  const { color, icon, touchTarget, type } = useTheme().tokens;
  const slot = { minWidth: touchTarget, minHeight: touchTarget };
  const { altFontFamily: fontFamily, altWeight: fontWeight } = type.label;
  const nav = leading && { ...LEADING[leading.kind], onPress: leading.onPress };

  // Sem botão, o lado fica reservado para o título continuar no centro.
  return (
    <View style={styles.bar}>
      {nav ? (
        <Pressable
          role="button"
          aria-label={t(nav.label)}
          onPress={nav.onPress}
          style={({ pressed }) => [styles.slot, slot, pressed && styles.pressed]}
        >
          <nav.Icon size={icon.size} strokeWidth={icon.strokeWidth} color={color.text} />
        </Pressable>
      ) : (
        <View style={slot} />
      )}
      <Text role="heading" style={[type.section, styles.title, { color: color.text }]}>
        {title}
      </Text>
      {action ? (
        <Pressable
          role="button"
          aria-label={action.label}
          onPress={action.onPress}
          style={({ pressed }) => [styles.slot, styles.action, slot, pressed && styles.pressed]}
        >
          <Text style={[type.label, { fontFamily, fontWeight, color: color.accent }]}>
            {action.label}
          </Text>
        </Pressable>
      ) : (
        <View style={slot} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  slot: { alignItems: 'center', justifyContent: 'center' },
  action: { paddingHorizontal: 4 },
  title: { flex: 1, textAlign: 'center' },
  pressed: { opacity: 0.6 },
});
