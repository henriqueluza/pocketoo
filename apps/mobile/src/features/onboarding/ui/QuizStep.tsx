import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, TextLink } from '@/shared/ui/button';
import { Mascote } from '@/shared/ui/mascot';
import { MascotBubble } from '@/shared/ui/mascot-bubble';
import { Steps } from '@/shared/ui/steps';
import { useTheme } from '@/shared/ui/theme';
import { TOTAL_PASSOS } from '../data/perguntas';

export interface QuizStepProps {
  readonly passo: number;
  readonly pergunta: string;
  readonly fala: string;
  readonly onBack: () => void;
  readonly onContinue: () => void;
  /** Link sob o botão: "Pular por agora" (padrão) ou "Não tenho empresa". */
  readonly saida: { readonly rotulo: string; readonly onPress: () => void };
  readonly children: ReactNode;
}

/** Moldura dos passos do quiz: progresso, mascote com fala, pergunta, botão e saída. */
export function QuizStep({
  passo,
  pergunta,
  fala,
  onBack,
  onContinue,
  saida,
  children,
}: QuizStepProps) {
  const { t } = useTranslation('onboarding');
  const { color, icon, touchTarget, type } = useTheme().tokens;

  return (
    <View style={[styles.screen, { backgroundColor: color.bg }]}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.top}>
          <Pressable
            role="button"
            aria-label={t('header.back', { ns: 'common' })}
            onPress={onBack}
            style={{ minWidth: touchTarget, minHeight: touchTarget, justifyContent: 'center' }}
          >
            <ChevronLeft size={icon.size} strokeWidth={icon.strokeWidth} color={color.text} />
          </Pressable>
          <View style={styles.steps}>
            <Steps current={passo} total={TOTAL_PASSOS} />
          </View>
          <Text style={[type.caption, { color: color.muted }]}>
            {t('quiz.contagem', { passo, total: TOTAL_PASSOS })}
          </Text>
        </View>
        <MascotBubble mascot={<Mascote name="carteira" size={96} />}>{fala}</MascotBubble>
        <Text role="heading" style={[type.question, { color: color.text }]}>
          {pergunta}
        </Text>
        <View style={styles.fields}>{children}</View>
      </ScrollView>
      <View style={styles.footer}>
        <Button label={t('quiz.continuar')} onPress={onContinue} />
        <TextLink label={saida.rotulo} onPress={saida.onPress} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { padding: 20, gap: 20 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  steps: { flex: 1 },
  fields: { gap: 12 },
  footer: { padding: 20, alignItems: 'stretch', gap: 4 },
});
