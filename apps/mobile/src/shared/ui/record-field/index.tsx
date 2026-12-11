import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface RecordFieldProps extends Pick<
  TextInputProps,
  'value' | 'onChangeText' | 'placeholder' | 'onSubmitEditing'
> {
  /** Rótulo já traduzido, lido pelo leitor de tela (o campo não tem rótulo visível). */
  readonly label: string;
  /** Ação à direita (por exemplo o microfone), já com o próprio rótulo. */
  readonly trailing?: React.ReactNode;
}

// `.inp`: 82 de altura e canto de 18 (o mesmo de `radius.option`); só existe neste campo.
const HEIGHT = 82;

/** Campo grande de registro (`.inp` de `docs/design/kit.css`): borda `accent`, texto 20/27. */
export function RecordField({ label, trailing, ...input }: RecordFieldProps) {
  const { color, radius, type } = useTheme().tokens;

  return (
    <View
      testID="record-field"
      style={[
        styles.box,
        { minHeight: HEIGHT, borderRadius: radius.option, borderColor: color.accent },
      ]}
    >
      <TextInput
        {...input}
        aria-label={label}
        placeholderTextColor={color.placeholder}
        style={[type.entry, styles.input, { color: color.text }]}
      />
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 17,
    borderWidth: 1,
  },
  input: { flex: 1, minWidth: 0, paddingVertical: 0 },
});
