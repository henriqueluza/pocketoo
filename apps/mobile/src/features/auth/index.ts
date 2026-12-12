export { useGuardaDeSessao } from './hooks/useGuardaDeSessao';
export { useSessao } from './hooks/useSessao';
export { criarContaComEmail, entrarComEmail, sair } from './storage/sessaoFirebase';
export {
  FalhaDeAutenticacao,
  SENHA_MINIMA,
  type Cadastro,
  type Entrada,
  type MotivoDaFalha,
  type Sessao,
} from './model/credenciais';
