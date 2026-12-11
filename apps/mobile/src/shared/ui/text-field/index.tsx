import { useId, useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface TextFieldProps extends Pick<
  TextInputProps,
  'value' | 'onChangeText' | 'placeholder' | 'keyboardType' | 'secureTextEntry' | 'editable'
> {
  /** Rótulo já traduzido; é também o rótulo lido pelo leitor de tela. */
  readonly label: string;
  /** Dica abaixo do campo, já traduzida. */
  readonly hint?: string;
  /** Mensagem de erro já traduzida; troca a dica e pinta o campo de `danger`. */
  readonly error?: string;
}

/**
 * Campo de formulário (`.in` de `docs/design/kit.css`): rótulo em cima, caixa de 52, foco com
 * borda `accent`, erro com borda `danger` e dica ou erro embaixo.
 */
export function TextField({ label, hint, error, editable = true, ...input }: TextFieldProps) {
  const { color, height, radius, type } = useTheme().tokens;
  const [focused, setFocused] = useState(false);
  const noteId = useId();
  const note = error ?? hint;
  const border = error ? color.danger : focused ? color.accent : 'transparent';

  return (
    <View>
      <Text style={[type.label, { color: color.muted }]}>{label}</Text>
      <TextInput
        {...input}
        editable={editable}
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        aria-disabled={!editable}
        placeholderTextColor={color.placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          type.body,
          styles.box,
          {
            minHeight: height.formField,
            borderRadius: radius.field,
            borderColor: border,
            backgroundColor: focused || error ? color.bg : color.surface,
            color: color.text,
          },
        ]}
      />
      {note && (
        <Text
          nativeID={noteId}
          role={error ? 'alert' : undefined}
          style={[type.caption, styles.note, { color: error ? color.danger : color.muted }]}
        >
          {note}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { marginTop: 6, paddingHorizontal: 16, borderWidth: 1 },
  note: { marginTop: 6 },
});
