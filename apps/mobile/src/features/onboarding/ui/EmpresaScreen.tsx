import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { Chip } from '@/shared/ui/chip';
import { TextField } from '@/shared/ui/text-field';
import { useTheme } from '@/shared/ui/theme';
import { FREQUENCIAS, PASSO_EMPRESA, RAMOS } from '../data/perguntas';
import { useQuiz } from '../hooks/useQuiz';
import { limparNome, type Empresa } from '../model/quiz';
import type { QuizScreenProps } from './PerguntaScreen';
import { QuizStep } from './QuizStep';

const VAZIA: Empresa = { nome: '', ramo: null, dinheiroProprio: null };

/** Sua empresa (tela 14). "Não tenho empresa" pula o passo e segue. */
export function EmpresaScreen({ onNext, onBack }: QuizScreenProps) {
  const { t } = useTranslation('onboarding');
  const { color, type } = useTheme().tokens;
  const quiz = useQuiz();
  const [rascunho, setRascunho] = useState<Empresa | null>(null);
  if (!quiz.pronto) return null;
  const empresa = rascunho ?? quiz.respostas.empresa ?? VAZIA;
  const mudar = (parcial: Partial<Empresa>) => setRascunho({ ...empresa, ...parcial });
  const alternar = (campo: 'ramo' | 'dinheiroProprio', id: string) =>
    mudar({ [campo]: empresa[campo] === id ? null : id });

  const grupo = (campo: 'ramo' | 'dinheiroProprio', ids: readonly string[], chave: string) => (
    <View style={styles.group}>
      <Text style={[type.label, { color: color.muted }]}>{t(`quiz.empresa.${chave}`)}</Text>
      <View style={styles.chips}>
        {ids.map((id) => (
          <Chip
            key={id}
            label={t(`quiz.empresa.${campo}.${id}`)}
            selected={empresa[campo] === id}
            onPress={() => alternar(campo, id)}
          />
        ))}
      </View>
    </View>
  );

  return (
    <QuizStep
      passo={PASSO_EMPRESA}
      pergunta={t('quiz.empresa.titulo')}
      fala={t('quiz.empresa.fala')}
      onBack={onBack}
      onContinue={() => {
        quiz.salvar({
          empresa: { ...empresa, nome: limparNome(empresa.nome) },
          semEmpresa: false,
        });
        onNext();
      }}
      saida={{
        rotulo: t('quiz.empresa.semEmpresa'),
        onPress: () => {
          quiz.salvar({ empresa: null, semEmpresa: true });
          onNext();
        },
      }}
    >
      <TextField
        label={t('quiz.empresa.nome')}
        value={empresa.nome}
        onChangeText={(nome) => mudar({ nome })}
      />
      {grupo('ramo', RAMOS, 'ramoTitulo')}
      {grupo('dinheiroProprio', FREQUENCIAS, 'dinheiroProprioTitulo')}
    </QuizStep>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
