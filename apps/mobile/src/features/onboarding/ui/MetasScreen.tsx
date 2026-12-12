import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TextField } from '@/shared/ui/text-field';
import { METAS } from '../data/perguntas';
import { centavosDe, textoDe } from '../model/quiz';
import { PerguntaScreen, type QuizScreenProps } from './PerguntaScreen';

/** Metas (tela 13): escolha de metas mais o quanto guardar por mês, em campo opcional. */
export function MetasScreen(props: QuizScreenProps) {
  const { t } = useTranslation('onboarding');
  const [digitado, setDigitado] = useState<string | null>(null);
  const texto = (salvo: number | null) => digitado ?? textoDe(salvo);
  return (
    <PerguntaScreen
      {...props}
      pergunta={METAS}
      chave="metas"
      salvarExtra={(quiz) => ({
        metaMensalMinor: centavosDe(texto(quiz.respostas.metaMensalMinor)),
      })}
    >
      {(quiz) => (
        <TextField
          label={t('quiz.metas.valor')}
          keyboardType="numeric"
          placeholder={t('quiz.metas.valorExemplo')}
          value={texto(quiz.respostas.metaMensalMinor)}
          onChangeText={setDigitado}
        />
      )}
    </PerguntaScreen>
  );
}
