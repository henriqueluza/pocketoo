import { instalarFiltroDeErros, MENSAGEM_REMOVIDA, semDadosPessoais } from '../filtroDeErros';

const PESSOAIS = ['1.234,56', 'Mercado do Zé', 'ana.souza@exemplo.com', 'Ana Souza'];
const MENSAGEM = `Falha ao salvar R$ 1.234,56 "Mercado do Zé" de Ana Souza <ana.souza@exemplo.com>`;

function textoDoRelato(erro: Error): string {
  return JSON.stringify({ ...erro, name: erro.name, message: erro.message, stack: erro.stack });
}

describe('semDadosPessoais', () => {
  it('não leva valor, descrição de lançamento, e-mail nem nome', () => {
    const relato = textoDoRelato(semDadosPessoais(new TypeError(MENSAGEM)));
    for (const dado of PESSOAIS) expect(relato).not.toContain(dado);
    expect(relato).toContain(MENSAGEM_REMOVIDA);
  });

  it('mantém o tipo do erro e os quadros da pilha', () => {
    const erro = new TypeError(MENSAGEM);
    erro.stack = `TypeError: ${MENSAGEM}\n    at salvar (index.bundle:10:5)\n    at onPress (index.bundle:20:7)`;
    const limpo = semDadosPessoais(erro);
    expect(limpo.name).toBe('TypeError');
    expect(limpo.stack).toBe(
      `TypeError: ${MENSAGEM_REMOVIDA}\n    at salvar (index.bundle:10:5)\n    at onPress (index.bundle:20:7)`,
    );
  });

  it('descarta a pilha quando ela não começa pela mensagem conhecida', () => {
    const erro = new Error('x');
    erro.stack = `Error: ${MENSAGEM}\n    at salvar (index.bundle:10:5)`;
    expect(semDadosPessoais(erro).stack).toBe(`Error: ${MENSAGEM_REMOVIDA}`);
  });

  it('usa o código do Firebase como mensagem e ignora código com texto livre', () => {
    const doFirebase = Object.assign(new Error(MENSAGEM), { code: 'firestore/permission-denied' });
    expect(semDadosPessoais(doFirebase).message).toBe('firestore/permission-denied');

    const livre = Object.assign(new Error('x'), { code: 'ana.souza@exemplo.com' });
    expect(semDadosPessoais(livre).message).toBe(MENSAGEM_REMOVIDA);
  });

  it('não copia campos extras, causa nem nome de erro com texto livre', () => {
    const erro = Object.assign(new Error(MENSAGEM, { cause: MENSAGEM }), { valor: 1234.56 });
    erro.name = 'Erro de Ana Souza';
    const limpo = semDadosPessoais(erro);
    expect(limpo.name).toBe('Error');
    expect(limpo.cause).toBeUndefined();
    for (const dado of PESSOAIS) expect(textoDoRelato(limpo)).not.toContain(dado);
    expect(textoDoRelato(limpo)).not.toContain('1234.56');
  });

  it('transforma o que não é Error em erro sem conteúdo', () => {
    for (const lancado of [MENSAGEM, { email: 'ana.souza@exemplo.com' }, 1234.56, undefined]) {
      const limpo = semDadosPessoais(lancado);
      expect(limpo).toBeInstanceOf(Error);
      expect(limpo.stack).toBe(`Error: ${MENSAGEM_REMOVIDA}`);
    }
  });
});

describe('instalarFiltroDeErros', () => {
  it('o manipulador anterior (Crashlytics) recebe só o erro limpo e o mesmo `fatal`', () => {
    const anterior = jest.fn();
    let atual: (erro: unknown, fatal?: boolean) => void = anterior;
    instalarFiltroDeErros({
      getGlobalHandler: () => atual,
      setGlobalHandler: (novo) => {
        atual = novo;
      },
    });

    atual(new Error(MENSAGEM), true);

    expect(anterior).toHaveBeenCalledTimes(1);
    const [recebido, fatal] = anterior.mock.calls[0] as [Error, boolean];
    expect(fatal).toBe(true);
    expect(recebido.message).toBe(MENSAGEM_REMOVIDA);
    for (const dado of PESSOAIS) expect(textoDoRelato(recebido)).not.toContain(dado);
  });
});
