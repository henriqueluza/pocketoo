import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from '@react-native-firebase/auth';
import { clearPersistence, terminate } from '@react-native-firebase/firestore';
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';
import {
  criarContaComEmail,
  entrarComEmail,
  observarSessao,
  sair,
} from '../storage/sessaoFirebase';

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: () => 'auth',
  signInWithEmailAndPassword: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  updateProfile: jest.fn(),
  signOut: jest.fn(),
  onAuthStateChanged: jest.fn(),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => 'banco',
  terminate: jest.fn(),
  clearPersistence: jest.fn(),
}));
const mockCofre = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  setItemAsync: jest.fn(async (chave: string, valor: string) => void mockCofre.set(chave, valor)),
  getItemAsync: jest.fn(async (chave: string) => mockCofre.get(chave) ?? null),
  deleteItemAsync: jest.fn(async (chave: string) => void mockCofre.delete(chave)),
}));

const ana = { nome: 'Ana', email: 'ana@exemplo.com', senha: 'senha-secreta' };
const log = jest.spyOn(console, 'log');
const avisoDeErro = jest.spyOn(console, 'error');
let mudarUsuario: (usuario: { uid: string } | null) => void = () => {};

beforeEach(() => {
  jest.clearAllMocks();
  mockCofre.clear();
  jest.mocked(onAuthStateChanged).mockImplementation((_, aoMudar) => {
    mudarUsuario = aoMudar as typeof mudarUsuario;
    return jest.fn();
  });
});

afterEach(() => {
  // Nenhuma credencial em log, em nenhum caminho.
  const escrito = JSON.stringify([log.mock.calls, avisoDeErro.mock.calls]);
  expect(escrito).not.toContain(ana.email);
  expect(escrito).not.toContain(ana.senha);
});

it('entra com e-mail e senha e guarda a sessão no secure-store, sem a senha', async () => {
  jest.mocked(signInWithEmailAndPassword).mockResolvedValue({ user: { uid: 'u1' } } as never);
  await entrarComEmail(ana);
  expect(signInWithEmailAndPassword).toHaveBeenCalledWith('auth', ana.email, ana.senha);
  expect(setItemAsync).toHaveBeenCalledWith(
    'pocketoo.sessao',
    JSON.stringify({ uid: 'u1', provedor: 'email' }),
  );
});

it('senha errada e conta inexistente dão o mesmo erro genérico', async () => {
  for (const code of ['auth/wrong-password', 'auth/user-not-found']) {
    jest.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({ code, message: ana.email });
    await expect(entrarComEmail(ana)).rejects.toMatchObject({ motivo: 'credenciais-invalidas' });
  }
  expect(setItemAsync).not.toHaveBeenCalled();
});

it('cria a conta com o nome e guarda a sessão; senha curta nem chega ao Firebase', async () => {
  jest.mocked(createUserWithEmailAndPassword).mockResolvedValue({ user: { uid: 'u2' } } as never);
  await criarContaComEmail(ana);
  expect(updateProfile).toHaveBeenCalledWith({ uid: 'u2' }, { displayName: 'Ana' });
  expect(mockCofre.get('pocketoo.sessao')).toContain('u2');

  jest.mocked(createUserWithEmailAndPassword).mockClear();
  await expect(criarContaComEmail({ ...ana, senha: '1234567' })).rejects.toMatchObject({
    motivo: 'senha-fraca',
  });
  expect(createUserWithEmailAndPassword).not.toHaveBeenCalled();
});

it('sair apaga a sessão e o cache local, mesmo se o Firebase falhar', async () => {
  mockCofre.set('pocketoo.sessao', '{}');
  jest.mocked(signOut).mockRejectedValueOnce(new Error('falhou'));
  await expect(sair()).rejects.toThrow('falhou');
  expect(deleteItemAsync).toHaveBeenCalledWith('pocketoo.sessao');
  expect(mockCofre.size).toBe(0);
  expect(terminate).toHaveBeenCalledWith('banco');
  expect(clearPersistence).toHaveBeenCalledWith('banco');
  expect(jest.mocked(terminate).mock.invocationCallOrder[0]).toBeLessThan(
    jest.mocked(clearPersistence).mock.invocationCallOrder[0]!,
  );
});

it('observa a sessão: só vale com a conta do Firebase e o registro do secure-store', async () => {
  const aoMudar = jest.fn();
  const parar = observarSessao(aoMudar);

  mudarUsuario({ uid: 'u1' }); // O Firebase lembra a conta, mas não há sessão guardada.
  await waitForCalls(aoMudar, 1);
  expect(aoMudar).toHaveBeenLastCalledWith(null);

  jest.mocked(signInWithEmailAndPassword).mockResolvedValue({ user: { uid: 'u1' } } as never);
  await entrarComEmail(ana); // Guardar a sessão avisa quem observa.
  await waitForCalls(aoMudar, 2);
  expect(aoMudar).toHaveBeenLastCalledWith({ uid: 'u1', provedor: 'email' });

  await sair();
  mudarUsuario(null);
  await waitForCalls(aoMudar, 4);
  expect(aoMudar).toHaveBeenLastCalledWith(null);

  parar();
  jest.mocked(getItemAsync).mockRejectedValueOnce(new Error('keystore'));
  mudarUsuario({ uid: 'u1' });
  expect(aoMudar).toHaveBeenCalledTimes(4);
});

async function waitForCalls(fn: jest.Mock, vezes: number) {
  for (let i = 0; i < 10 && fn.mock.calls.length < vezes; i++) await Promise.resolve();
  expect(fn).toHaveBeenCalledTimes(vezes);
}
