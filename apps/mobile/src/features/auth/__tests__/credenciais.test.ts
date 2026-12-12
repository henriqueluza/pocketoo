import { falhaDe, sessaoDe, validarEntrada } from '../model/credenciais';

const motivo = (acao: () => unknown) => {
  try {
    acao();
  } catch (erro) {
    return (erro as { motivo?: string }).motivo;
  }
};
it('senha com mínimo de 8 caracteres e e-mail válido, antes de chamar o Firebase', () => {
  expect(validarEntrada({ email: 'fabiana@exemplo.com', senha: '12345678' })).toBeTruthy();
  for (const dados of [
    { email: 'fabiana@exemplo.com', senha: '1234567' },
    { email: 'fabiana@', senha: '12345678' },
  ]) {
    expect(motivo(() => validarEntrada(dados))).toBe('credenciais-invalidas');
  }
});

it('nenhum erro revela se o e-mail tem conta', () => {
  const codigos = ['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential'];
  expect(codigos.map((code) => falhaDe({ code }).motivo)).toEqual(
    Array(3).fill('credenciais-invalidas'),
  );
  expect(falhaDe({ code: 'toString' }).motivo).toBe('erro-inesperado');
  expect(falhaDe(null).motivo).toBe('erro-inesperado');
});

it('o erro não carrega o e-mail nem a mensagem original', () => {
  const original = Object.assign(new Error('ana@exemplo.com senha123'), { code: 'auth/x' });
  const falha = falhaDe(original);
  expect(`${falha.message} ${falha.stack}`).not.toMatch(/ana@|senha123/);
});

it('a sessão guardada vale só para a mesma conta e com formato conhecido', () => {
  const guardada = JSON.stringify({ uid: 'ana', provedor: 'email' });
  expect(sessaoDe(guardada, 'ana')).toEqual({ uid: 'ana', provedor: 'email' });
  expect(sessaoDe(guardada, 'bia')).toBeNull();
  expect(sessaoDe(JSON.stringify({ uid: 'ana', provedor: 'x' }), 'ana')).toBeNull();
  expect(sessaoDe('{quebrado', 'ana')).toBeNull();
});
