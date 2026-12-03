import { StyleSheet, Text, View } from 'react-native';
import { useTheme, type ThemeTokens } from '@/shared/ui/theme';

export interface CategoryTileProps {
  /** Nome da categoria; o quadrado mostra a inicial. */
  readonly name: string;
  readonly category: keyof ThemeTokens['category'];
  readonly size?: 'default' | 'small';
}

/**
 * Quadrado de categoria (`.tile` de `docs/design/kit.css`). É decorativo para o leitor de tela:
 * o nome da categoria aparece em texto ao lado.
 */
export function CategoryTile({ name, category, size = 'default' }: CategoryTileProps) {
  const { tokens } = useTheme();
  const { color, radius, type } = tokens;
  const small = size === 'small';
  const side = small ? 28 : 40;
  const initial = Array.from(name.trim())[0]?.toLocaleUpperCase('pt-BR');

  return (
    <View
      testID="category-tile"
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tile,
        {
          width: side,
          height: side,
          borderRadius: small ? radius.tileSmall : radius.tile,
          backgroundColor: tokens.category[category],
        },
      ]}
    >
      <Text
        // O quadrado tem lado fixo e a inicial não carrega informação que o nome não traga.
        allowFontScaling={false}
        style={[type.button, small && styles.smallInitial, { color: color.text }]}
      >
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
  smallInitial: { fontSize: 13, lineHeight: 18 },
});
