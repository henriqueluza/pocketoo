import { getCrashlytics } from '@react-native-firebase/crashlytics';
import { iniciarCrashlytics } from '..';
import { MENSAGEM_REMOVIDA, semDadosPessoais } from '../filtroDeErros';

jest.mock('@react-native-firebase/crashlytics', () => ({ getCrashlytics: jest.fn() }));
// O índice também exporta o App Check, cujo módulo nativo não existe no Jest.
jest.mock('../appCheck', () => ({ iniciarAppCheck: jest.fn() }));

const PESSOAIS = ['1.234,56', '1234.56', 'Mercado do Zé', 'ana.souza@exemplo.com', 'Ana Souza'];
const MENSAGEM = 'Falha ao salvar R$ 1.234,56 "Mercado do Zé" de Ana Souza <ana.souza@exemplo.com>';
const QUADROS = '    at salvar (index.bundle:10:5)\n    at onPress (index.bundle:20:7)';

function semPessoais(erro: Error) {
  const relato = JSON.stringify({ ...erro, n: erro.name, m: erro.message, s: erro.stack });
  for (const dado of PESSOAIS) expect(relato).not.toContain(dado);
}

function comManipulador(coletaLigada: boolean) {
  jest
    .mocked(getCrashlytics)
    .mockReturnValue({ isCrashlyticsCollectionEnabled: coletaLigada } as never);
  const anterior = jest.fn();
  let atual: (erro: unknown, fatal?: boolean) => void = anterior;
  iniciarCrashlytics({ getGlobalHandler: () => atual, setGlobalHandler: (novo) => (atual = novo) });
  return { anterior, atual };
}

it('não leva valor, descrição, e-mail nem nome; mantém tipo e quadros da pilha', () => {
  const erro = Object.assign(new TypeError(MENSAGEM, { cause: MENSAGEM }), { valor: 1234.56 });
  erro.stack = `TypeError: ${MENSAGEM}\n${QUADROS}`;
  const limpo = semDadosPessoais(erro);
  semPessoais(limpo);
  expect(limpo.cause).toBeUndefined();
  expect(limpo.stack).toBe(`TypeError: ${MENSAGEM_REMOVIDA}\n${QUADROS}`);
});

it('descarta pilha que não começa pela mensagem e nome de erro com texto livre', () => {
  const erro = new Error('x');
  erro.stack = `Error: ${MENSAGEM}\n${QUADROS}`;
  expect(semDadosPessoais(erro).stack).toBe(`Error: ${MENSAGEM_REMOVIDA}`);
  erro.name = 'Erro de Ana Souza';
  semPessoais(semDadosPessoais(erro));
});

it('usa só código do Firebase como mensagem', () => {
  const doFirebase = Object.assign(new Error(MENSAGEM), { code: 'firestore/permission-denied' });
  expect(semDadosPessoais(doFirebase).message).toBe('firestore/permission-denied');
  const livre = Object.assign(new Error('x'), { code: 'ana.souza@exemplo.com' });
  expect(semDadosPessoais(livre).message).toBe(MENSAGEM_REMOVIDA);
});

it('transforma o que não é Error em erro sem conteúdo', () => {
  for (const lancado of [MENSAGEM, { email: 'ana.souza@exemplo.com' }, 1234.56, undefined]) {
    expect(semDadosPessoais(lancado).stack).toBe(`Error: ${MENSAGEM_REMOVIDA}`);
  }
});

it('com a coleta ligada, o Crashlytics recebe só o erro limpo e o mesmo `fatal`', () => {
  const { anterior, atual } = comManipulador(true);
  atual(new Error(MENSAGEM), true);
  semPessoais(anterior.mock.calls[0][0]);
  expect(anterior).toHaveBeenCalledWith(expect.any(Error), true);
});

it('com a coleta desligada (desenvolvimento), o manipulador fica como estava', () => {
  const { anterior, atual } = comManipulador(false);
  expect(atual).toBe(anterior);
});
