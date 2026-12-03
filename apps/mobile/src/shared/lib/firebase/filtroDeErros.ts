// Relatos ao Crashlytics não levam dados pessoais (ADR-0001, ameaça 4). Mensagem de erro é texto
// livre e pode trazer valor, descrição de lançamento, e-mail ou nome; nenhum filtro por padrão
// pega nome ou descrição com segurança. Por isso a mensagem nunca sai do aparelho: só o tipo do
// erro, o código do Firebase (quando houver) e os quadros da pilha, que são nomes de função.

export const MENSAGEM_REMOVIDA = '[mensagem removida]';

const NOME_SEGURO = /^[A-Za-z]{1,40}$/;
// Código de erro do @react-native-firebase, como `firestore/permission-denied`.
const CODIGO_SEGURO = /^[a-z0-9-]{1,40}\/[a-z0-9-]{1,60}$/;

export function semDadosPessoais(erro: unknown): Error {
  const original = erro instanceof Error ? erro : undefined;
  const nome = original && NOME_SEGURO.test(original.name) ? original.name : 'Error';
  const codigo: unknown = (original as { code?: unknown } | undefined)?.code;
  const mensagem =
    typeof codigo === 'string' && CODIGO_SEGURO.test(codigo) ? codigo : MENSAGEM_REMOVIDA;

  const limpo = new Error(mensagem);
  limpo.name = nome;
  limpo.stack = [`${nome}: ${mensagem}`, ...quadrosDaPilha(original)].join('\n');
  return limpo;
}

// A pilha começa repetindo `Nome: mensagem`; o que vem depois são os quadros. Se o começo não
// bate com a mensagem conhecida, a pilha inteira é descartada em vez de arriscar vazar texto.
function quadrosDaPilha(erro: Error | undefined): string[] {
  if (!erro?.stack) return [];
  const cabecalho = erro.message ? `${erro.name}: ${erro.message}` : erro.name;
  if (!erro.stack.startsWith(`${cabecalho}\n`)) return [];
  return erro.stack.slice(cabecalho.length + 1).split('\n');
}

type ManipuladorDeErro = (erro: unknown, fatal?: boolean) => void;

export interface UtilitariosDeErro {
  getGlobalHandler(): ManipuladorDeErro;
  setGlobalHandler(manipulador: ManipuladorDeErro): void;
}

// Fica na frente do manipulador global já instalado (o do Crashlytics), que passa a receber o
// erro já limpo e segue a cadeia normal do React Native.
export function instalarFiltroDeErros(utilitarios: UtilitariosDeErro): void {
  const anterior = utilitarios.getGlobalHandler();
  utilitarios.setGlobalHandler((erro, fatal) => anterior(semDadosPessoais(erro), fatal));
}
