import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from '@react-native-firebase/auth';
import { clearPersistence, terminate } from '@react-native-firebase/firestore';
import { deleteItemAsync, setItemAsync } from 'expo-secure-store';
import { entrarComEmail, observarSessao, sair } from '../storage/sessaoFirebase';

jest.mock('@react-native-firebase/auth', () => ({
  getAuth: () => 'auth',
  signInWithEmailAndPassword: jest.fn(),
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

const ana = { email: 'ana@exemplo.com', senha: 'senha-secreta' };
const saidas = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
  jest.spyOn(console, m),
);
let mudarUsuario: (usuario: { uid: string } | null) => void = () => {};
const sessaoU1 = JSON.stringify({ uid: 'u1', provedor: 'email' });

beforeEach(() => {
  jest.clearAllMocks();
  mockCofre.clear();
  jest.mocked(onAuthStateChanged).mockImplementation((_, aoMudar) => {
    mudarUsuario = aoMudar as typeof mudarUsuario;
    return jest.fn();
  });
  jest.mocked(signInWithEmailAndPassword).mockResolvedValue({ user: { uid: 'u1' } } as never);
});

afterEach(() => {
  // Nenhuma credencial em log, em nenhum caminho.
  const escrito = JSON.stringify(saidas.map((saida) => saida.mock.calls));
  expect(escrito).not.toMatch(new RegExp(`${ana.email}|${ana.senha}`));
});

it('entra com e-mail e senha e guarda a sessão no secure-store, sem a senha', async () => {
  await entrarComEmail(ana);
  expect(signInWithEmailAndPassword).toHaveBeenCalledWith('auth', ana.email, ana.senha);
  expect(setItemAsync).toHaveBeenCalledWith('pocketoo.sessao', sessaoU1);
});

it('senha errada e conta inexistente dão o mesmo erro genérico', async () => {
  for (const code of ['auth/wrong-password', 'auth/user-not-found']) {
    jest.mocked(signInWithEmailAndPassword).mockRejectedValueOnce({ code, message: ana.email });
    await expect(entrarComEmail(ana)).rejects.toMatchObject({ motivo: 'credenciais-invalidas' });
  }
  expect(setItemAsync).not.toHaveBeenCalled();
});

it('senha com menos de 8 caracteres nem chega ao Firebase', async () => {
  await expect(entrarComEmail({ ...ana, senha: '1234567' })).rejects.toMatchObject({
    motivo: 'credenciais-invalidas',
  });
  expect(signInWithEmailAndPassword).not.toHaveBeenCalled();
});

it('sair apaga a sessão e o cache local, mesmo se o Firebase falhar', async () => {
  mockCofre.set('pocketoo.sessao', sessaoU1);
  jest.mocked(signOut).mockRejectedValueOnce(new Error('falhou'));
  await expect(sair()).rejects.toThrow('falhou');
  expect(deleteItemAsync).toHaveBeenCalledWith('pocketoo.sessao');
  expect(mockCofre.size).toBe(0);
  const parou = jest.mocked(terminate).mock;
  const limpou = jest.mocked(clearPersistence).mock;
  expect(parou.calls).toEqual([['banco']]);
  expect(limpou.calls).toEqual([['banco']]); // Só depois de parar a instância:
  expect(parou.invocationCallOrder[0]).toBeLessThan(limpou.invocationCallOrder[0]!);
});

it('a sessão só vale com a conta do Firebase e o registro do secure-store', async () => {
  const aoMudar = jest.fn();
  const parar = observarSessao(aoMudar);
  const ultimoAviso = async (vezes: number) => {
    for (let i = 0; i < 10 && aoMudar.mock.calls.length < vezes; i++) await Promise.resolve();
    expect(aoMudar).toHaveBeenCalledTimes(vezes);
    return aoMudar.mock.lastCall?.[0];
  };

  mudarUsuario({ uid: 'u1' }); // O Firebase lembra a conta, mas não há sessão guardada.
  expect(await ultimoAviso(1)).toBeNull();
  await entrarComEmail(ana); // Guardar a sessão avisa quem observa.
  expect(await ultimoAviso(2)).toEqual({ uid: 'u1', provedor: 'email' });
  await sair();
  expect(await ultimoAviso(3)).toBeNull();

  parar(); // Para de ouvir o Firebase e as gravações da sessão.
  expect(jest.mocked(onAuthStateChanged).mock.results[0]?.value).toHaveBeenCalled();
  await entrarComEmail(ana);
  expect(aoMudar).toHaveBeenCalledTimes(3);
});
