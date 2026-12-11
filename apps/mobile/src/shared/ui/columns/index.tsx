import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface ColumnsProps {
  /** Uma coluna por filho; a divisória fica entre elas. */
  readonly children: ReactNode;
}

/** Colunas de valores (`.cols` de `docs/design/kit.css`) com divisória de 1 entre elas. */
export function Columns({ children }: ColumnsProps) {
  const { color } = useTheme().tokens;

  return (
    <View style={styles.row}>
      {Children.toArray(children).map((child, index) => (
        <View
          key={index}
          testID="column"
          style={[
            styles.column,
            index > 0 && {
              paddingLeft: 17,
              borderLeftWidth: 1,
              borderLeftColor: color.navBorder,
            },
          ]}
        >
          {child}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  column: { flex: 1 },
});
