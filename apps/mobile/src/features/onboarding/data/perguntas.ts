// Perguntas e opções do quiz. Mudar texto ou opção é mexer aqui e em `locales/pt-BR.json`,
// nunca nas telas. Os `id` são o que fica gravado no perfil; os textos vêm do i18n.
export const TOTAL_PASSOS = 6;

export interface Opcao {
  readonly id: string;
  readonly rotulo: string; // chave i18n
}

export interface Pergunta<Campo extends string> {
  readonly campo: Campo;
  readonly passo: number; // posição no progresso, de 1 a TOTAL_PASSOS
  readonly multipla: boolean;
  readonly opcoes: readonly Opcao[];
}

const opcoes = (grupo: string, ids: readonly string[]): readonly Opcao[] =>
  ids.map((id) => ({ id, rotulo: `quiz.${grupo}.opcoes.${id}` }));

export const PROBLEMAS: Pergunta<'problemas'> = {
  campo: 'problemas',
  passo: 2,
  multipla: true,
  opcoes: opcoes('problemas', ['misturo', 'eventos', 'semRumo', 'esqueco']),
};

export const HABITOS: Pergunta<'habito'> = {
  campo: 'habito',
  passo: 3,
  multipla: false,
  opcoes: opcoes('habitos', ['naoAnoto', 'celular', 'planilha', 'cabeca']),
};

export const METAS: Pergunta<'metas'> = {
  campo: 'metas',
  passo: 4,
  multipla: true,
  opcoes: opcoes('metas', ['reserva', 'divida', 'eventos']),
};

export const PASSO_EMPRESA = 5;
export const RAMOS = ['eventos', 'comercio', 'servicos', 'outro'] as const;
export const FREQUENCIAS = ['sempre', 'asVezes', 'nunca'] as const;
