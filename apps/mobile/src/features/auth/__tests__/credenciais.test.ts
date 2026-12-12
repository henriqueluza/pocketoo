import {
  falhaDe,
  FalhaDeAutenticacao,
  sessaoDe,
  validarCadastro,
  validarEntrada,
} from '../model/credenciais';

const motivo = (acao: () => unknown) => {
  try {
    acao();
  } catch (erro) {
    return (erro as FalhaDeAutenticacao).motivo;
  }
  return 'passou';
};

describe('senha com mínimo de 8 caracteres', () => {
  it('recusa o cadastro com 7 e aceita com 8', () => {
    const dados = { nome: ' Fabiana ', email: 'fabiana@exemplo.com', senha: '1234567' };
    expect(motivo(() => validarCadastro(dados))).toBe('senha-fraca');
    expect(validarCadastro({ ...dados, senha: '12345678' })).toEqual({
      nome: 'Fabiana',
      email: 'fabiana@exemplo.com',
      senha: '12345678',
    });
  });

  it('cadastro sem nome ou com e-mail inválido não chega ao Firebase', () => {
    expect(motivo(() => validarCadastro({ nome: ' ', email: 'a@b.co', senha: '12345678' }))).toBe(
      'dados-invalidos',
    );
    expect(motivo(() => validarCadastro({ nome: 'Ana', email: 'ana', senha: '12345678' }))).toBe(
      'dados-invalidos',
    );
  });

  it('entrada com senha curta ou e-mail inválido falha como credencial inválida', () => {
    expect(motivo(() => validarEntrada({ email: 'a@b.co', senha: 'curta' }))).toBe(
      'credenciais-invalidas',
    );
    expect(motivo(() => validarEntrada({ email: 'a@', senha: '12345678' }))).toBe(
      'credenciais-invalidas',
    );
  });
});

describe('erros que não revelam se o e-mail existe', () => {
  it.each(['auth/user-not-found', 'auth/wrong-password', 'auth/invalid-credential'])(
    '%s vira a mesma mensagem genérica',
    (code) => expect(falhaDe({ code }).motivo).toBe('credenciais-invalidas'),
  );

  it('e-mail já cadastrado no cadastro não diz que a conta existe', () => {
    expect(falhaDe({ code: 'auth/email-already-in-use' }).motivo).toBe('cadastro-nao-concluido');
  });

  it('código desconhecido, ausente ou herdado do protótipo vira erro inesperado', () => {
    expect(falhaDe({ code: 'auth/qualquer' }).motivo).toBe('erro-inesperado');
    expect(falhaDe(new Error('x')).motivo).toBe('erro-inesperado');
    expect(falhaDe({ code: 'toString' }).motivo).toBe('erro-inesperado');
    expect(falhaDe(null).motivo).toBe('erro-inesperado');
  });

  it('o erro não carrega o e-mail nem a mensagem original', () => {
    const original = Object.assign(new Error('ana@exemplo.com senha123'), {
      code: 'auth/wrong-password',
    });
    const falha = falhaDe(original);
    expect(falha.message).toBe('credenciais-invalidas');
    expect(JSON.stringify({ ...falha, stack: falha.stack })).not.toMatch(/ana@|senha123/);
  });
});

describe('sessão guardada', () => {
  it('vale só para a mesma conta e com provedor conhecido', () => {
    const guardada = JSON.stringify({ uid: 'ana', provedor: 'email' });
    expect(sessaoDe(guardada, 'ana')).toEqual({ uid: 'ana', provedor: 'email' });
    expect(sessaoDe(guardada, 'bia')).toBeNull();
    expect(sessaoDe(JSON.stringify({ uid: 'ana', provedor: 'x' }), 'ana')).toBeNull();
    expect(sessaoDe(null, 'ana')).toBeNull();
    expect(sessaoDe('{quebrado', 'ana')).toBeNull();
  });
});
