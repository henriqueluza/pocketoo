// Relatos ao Crashlytics não levam dados pessoais (ADR-0001, ameaça 4). A mensagem é texto livre e
// pode trazer valor, descrição de lançamento, e-mail ou nome, que nenhum padrão pega com segurança.
// Por isso ela nunca sai do aparelho: vão só o tipo, o código do Firebase e os quadros da pilha.
export const MENSAGEM_REMOVIDA = '[mensagem removida]';

const NOME_SEGURO = /^[A-Za-z]{1,40}$/;
const CODIGO_SEGURO = /^[a-z0-9-]{1,40}\/[a-z0-9-]{1,60}$/; // ex.: firestore/permission-denied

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

// A pilha repete `Nome: mensagem` e depois traz os quadros. Começo diferente: descarta tudo.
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

// O manipulador anterior (o do Crashlytics) passa a receber só o erro limpo.
export function instalarFiltroDeErros(utilitarios: UtilitariosDeErro): void {
  const anterior = utilitarios.getGlobalHandler();
  utilitarios.setGlobalHandler((erro, fatal) => anterior(semDadosPessoais(erro), fatal));
}
