import { PROBLEMAS, HABITOS, METAS, RAMOS, FREQUENCIAS } from '../data/perguntas';

export interface Empresa {
  readonly nome: string;
  readonly ramo: string | null;
  readonly dinheiroProprio: string | null;
}

// Nenhuma pergunta é obrigatória: tudo começa vazio e continua válido vazio.
export interface Respostas {
  readonly problemas: readonly string[];
  readonly habito: string | null;
  readonly metas: readonly string[];
  readonly metaMensalMinor: number | null;
  readonly empresa: Empresa | null;
  readonly semEmpresa: boolean;
}

export const RESPOSTAS_VAZIAS: Respostas = {
  problemas: [],
  habito: null,
  metas: [],
  metaMensalMinor: null,
  empresa: null,
  semEmpresa: false,
};

const NOME_MAX = 80;
const META_MAX_MINOR = 100_000_000_00;

const ids = (pergunta: { opcoes: readonly { id: string }[] }) => pergunta.opcoes.map((o) => o.id);
const dentro = (permitidos: readonly string[], valor: unknown): string | null =>
  typeof valor === 'string' && permitidos.includes(valor) ? valor : null;
const lista = (permitidos: readonly string[], valor: unknown): string[] =>
  Array.isArray(valor) ? permitidos.filter((id) => valor.includes(id)) : [];

/** Lê o que veio do perfil sem confiar nele: descarta o que não é uma opção conhecida. */
export function respostasDe(dados: unknown): Respostas {
  const quiz = (dados as { quiz?: Record<string, unknown> } | null | undefined)?.quiz;
  if (!quiz || typeof quiz !== 'object') return RESPOSTAS_VAZIAS;
  const meta = quiz.metaMensalMinor;
  const empresa = quiz.empresa as Record<string, unknown> | null | undefined;
  return {
    problemas: lista(ids(PROBLEMAS), quiz.problemas),
    habito: dentro(ids(HABITOS), quiz.habito),
    metas: lista(ids(METAS), quiz.metas),
    metaMensalMinor:
      typeof meta === 'number' && Number.isSafeInteger(meta) && meta > 0 && meta <= META_MAX_MINOR
        ? meta
        : null,
    empresa:
      empresa && typeof empresa === 'object'
        ? {
            nome: typeof empresa.nome === 'string' ? empresa.nome.slice(0, NOME_MAX) : '',
            ramo: dentro(RAMOS, empresa.ramo),
            dinheiroProprio: dentro(FREQUENCIAS, empresa.dinheiroProprio),
          }
        : null,
    semEmpresa: quiz.semEmpresa === true,
  };
}

export const alternar = (atuais: readonly string[], id: string): string[] =>
  atuais.includes(id) ? atuais.filter((x) => x !== id) : [...atuais, id];

/** "200", "200,5" ou "1.200,00" em centavos; vazio ou inválido vira `null`. */
export function centavosDe(texto: string): number | null {
  const limpo = texto.replace(/[^\d,]/g, '');
  const [inteiro = '', fracao = ''] = limpo.split(',');
  if (!inteiro && !fracao) return null;
  const centavos = Number(inteiro || '0') * 100 + Number(fracao.padEnd(2, '0').slice(0, 2));
  return centavos > 0 && centavos <= META_MAX_MINOR ? centavos : null;
}

export const limparNome = (nome: string): string => nome.trim().slice(0, NOME_MAX);

/** Centavos em texto de campo, "200,00"; sem valor, vazio. */
export const textoDe = (centavos: number | null): string =>
  centavos === null
    ? ''
    : `${Math.floor(centavos / 100)},${String(centavos % 100).padStart(2, '0')}`;
