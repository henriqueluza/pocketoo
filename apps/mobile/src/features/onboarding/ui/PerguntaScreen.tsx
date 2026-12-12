import { useTranslation } from 'react-i18next';
import { Option } from '@/shared/ui/option';
import { alternar } from '../model/quiz';
import type { Pergunta } from '../data/perguntas';
import { useQuiz } from '../hooks/useQuiz';
import { QuizStep } from './QuizStep';

export interface QuizScreenProps {
  readonly onNext: () => void;
  readonly onBack: () => void;
}

/** Passo de escolha a partir do arquivo de dados: texto, opções e se aceita várias. */
export function PerguntaScreen({
  pergunta,
  chave,
  children,
  onNext,
  onBack,
  salvarExtra,
}: QuizScreenProps & {
  readonly pergunta: Pergunta<'problemas' | 'habito' | 'metas'>;
  readonly chave: string; // grupo i18n: quiz.<chave>.titulo / fala
  readonly children?: (a: ReturnType<typeof useQuiz>) => React.ReactNode;
  readonly salvarExtra?: (a: ReturnType<typeof useQuiz>) => object;
}) {
  const { t } = useTranslation('onboarding');
  const quiz = useQuiz();
  if (!quiz.pronto) return null;
  const atual: string | readonly string[] | null = quiz.respostas[pergunta.campo];
  const marcadas: readonly string[] = Array.isArray(atual) ? atual : atual ? [atual as string] : [];

  const escolher = (id: string) =>
    quiz.mudar({
      [pergunta.campo]: pergunta.multipla ? alternar(marcadas, id) : marcadas[0] === id ? null : id,
    });

  return (
    <QuizStep
      passo={pergunta.passo}
      pergunta={t(`quiz.${chave}.titulo`)}
      fala={t(`quiz.${chave}.fala`)}
      onBack={onBack}
      onContinue={() => {
        quiz.salvar({ [pergunta.campo]: atual, ...salvarExtra?.(quiz) });
        onNext();
      }}
      saida={{ rotulo: t('quiz.pular'), onPress: onNext }}
    >
      {pergunta.opcoes.map((opcao) => (
        <Option
          key={opcao.id}
          label={t(opcao.rotulo)}
          kind={pergunta.multipla ? 'checkbox' : 'radio'}
          selected={marcadas.includes(opcao.id)}
          onPress={() => escolher(opcao.id)}
        />
      ))}
      {children?.(quiz)}
    </QuizStep>
  );
}
