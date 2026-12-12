import { z } from 'zod';

export const SENHA_MINIMA = 8; // ADR-0001: e-mail e senha com mínimo de 8 caracteres.

const email = z.email().max(254);
const senha = z.string().min(SENHA_MINIMA).max(128);

const entrada = z.object({ email, senha });
const cadastro = z.object({ nome: z.string().trim().min(1).max(60), email, senha });

export type Entrada = z.infer<typeof entrada>;
export type Cadastro = z.infer<typeof cadastro>;

// Motivos que a tela pode mostrar. Nenhum diz se o e-mail tem conta (proteção contra enumeração).
export type MotivoDaFalha =
  | 'credenciais-invalidas'
  | 'cadastro-nao-concluido'
  | 'dados-invalidos'
  | 'senha-fraca'
  | 'sem-internet'
  | 'muitas-tentativas'
  | 'erro-inesperado';

const MOTIVOS = new Map<string, MotivoDaFalha>(
  Object.entries({
    'auth/invalid-credential': 'credenciais-invalidas',
    'auth/invalid-login-credentials': 'credenciais-invalidas',
    'auth/user-not-found': 'credenciais-invalidas',
    'auth/wrong-password': 'credenciais-invalidas',
    'auth/user-disabled': 'credenciais-invalidas',
    'auth/invalid-email': 'credenciais-invalidas',
    'auth/email-already-in-use': 'cadastro-nao-concluido',
    'auth/account-exists-with-different-credential': 'cadastro-nao-concluido',
    'auth/weak-password': 'senha-fraca',
    'auth/network-request-failed': 'sem-internet',
    'auth/too-many-requests': 'muitas-tentativas',
  } satisfies Record<string, MotivoDaFalha>),
);

// O erro só leva o motivo: nem o e-mail, nem a senha, nem a mensagem original do Firebase.
export class FalhaDeAutenticacao extends Error {
  override readonly name = 'FalhaDeAutenticacao';
  constructor(readonly motivo: MotivoDaFalha) {
    super(motivo);
  }
}

// Conferido antes de chamar o Firebase: a regra de 8 caracteres vale mesmo sem a tela validar.
export function validarEntrada(dados: Entrada): Entrada {
  const resultado = entrada.safeParse(dados);
  if (!resultado.success) throw new FalhaDeAutenticacao('credenciais-invalidas');
  return resultado.data;
}

export function validarCadastro(dados: Cadastro): Cadastro {
  const resultado = cadastro.safeParse(dados);
  if (resultado.success) return resultado.data;
  const senhaCurta = resultado.error.issues.some((issue) => issue.path[0] === 'senha');
  throw new FalhaDeAutenticacao(senhaCurta ? 'senha-fraca' : 'dados-invalidos');
}

export function falhaDe(erro: unknown): FalhaDeAutenticacao {
  if (erro instanceof FalhaDeAutenticacao) return erro;
  const codigo = (erro as { code?: unknown } | null | undefined)?.code;
  const motivo = typeof codigo === 'string' ? MOTIVOS.get(codigo) : undefined;
  return new FalhaDeAutenticacao(motivo ?? 'erro-inesperado');
}

// O que o app guarda da sessão: o identificador da conta e por onde ela entrou. Sem token nem senha.
export interface Sessao {
  uid: string;
  provedor: 'google' | 'email';
}

export function sessaoDe(guardada: string | null, uidAtual: string): Sessao | null {
  if (!guardada) return null;
  try {
    const sessao = JSON.parse(guardada) as Partial<Sessao>;
    const provedorValido = sessao.provedor === 'google' || sessao.provedor === 'email';
    return sessao.uid === uidAtual && provedorValido ? (sessao as Sessao) : null;
  } catch {
    return null; // Registro corrompido vale como sem sessão: a usuária entra de novo.
  }
}
