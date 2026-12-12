import { StyleSheet, Text, View } from 'react-native';
import { Button, TextLink } from '@/shared/ui/button';
import { Mascote, type MascotName } from '@/shared/ui/mascot';
import { useTheme } from '@/shared/ui/theme';

export interface ErrorStateProps {
  /** Textos já traduzidos. O título diz o que houve; o corpo, que os dados estão a salvo. */
  readonly title: string;
  readonly message: string;
  /** Rótulo do botão principal ("Tentar de novo"). */
  readonly retryLabel: string;
  readonly onRetry: () => void;
  /** Mascote de 96; padrão: a carteira da tela 52. */
  readonly mascot?: MascotName;
  /** Saída secundária ("Ver o que está salvo no celular"). */
  readonly secondary?: { readonly label: string; readonly onPress: () => void };
}

/** Erro ao carregar (tela 52): mascote, texto e "Tentar de novo". O título é região viva (`polite`): o leitor de tela anuncia o erro ao aparecer. */
export function ErrorState({
  title,
  message,
  retryLabel,
  onRetry,
  mascot = 'carteira',
  secondary,
}: ErrorStateProps) {
  const { color, type } = useTheme().tokens;
  return (
    <View testID="error-state" style={styles.root}>
      <Mascote name={mascot} size={96} />
      <Text
        role="heading"
        accessibilityLiveRegion="polite"
        style={[type.question, styles.text, { color: color.text }]}
      >
        {title}
      </Text>
      <Text style={[type.support, styles.text, styles.message, { color: color.muted }]}>
        {message}
      </Text>
      <View style={styles.actions}>
        <Button label={retryLabel} onPress={onRetry} />
        {secondary && <TextLink {...secondary} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: 12 },
  text: { textAlign: 'center' },
  message: { marginBottom: 12 },
  actions: { alignSelf: 'stretch', alignItems: 'center', gap: 8 },
});
