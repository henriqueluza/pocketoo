import { fetchAndActivate, getRemoteConfig } from '@react-native-firebase/remote-config';
import { onAuthStateChanged } from '@react-native-firebase/auth';
import { doc, onSnapshot } from '@react-native-firebase/firestore';
import { carregarFlags, observarPlano } from '../storage/planoFirebase';

const remoteConfig: { defaultConfig: Record<string, boolean> } = { defaultConfig: {} };
jest.mock('@react-native-firebase/remote-config', () => ({
  getRemoteConfig: jest.fn(() => remoteConfig),
  fetchAndActivate: jest.fn(),
  getBoolean: jest.fn((rc: typeof remoteConfig, chave: string) => rc.defaultConfig[chave]),
}));
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(),
  onAuthStateChanged: jest.fn(),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  doc: jest.fn((_db: unknown, ...caminho: string[]) => caminho.join('/')),
  onSnapshot: jest.fn(),
}));

it('sem internet, as flags vêm dos padrões embutidos', async () => {
  jest.mocked(fetchAndActivate).mockRejectedValueOnce(new Error('offline'));
  await expect(carregarFlags()).resolves.toEqual({ planos_ativos: false });
  expect(getRemoteConfig).toHaveBeenCalled();
});

it('lê entitlements/{uid} da usuária logada e cai para free sem sessão ou com erro', () => {
  const aoMudar = jest.fn();
  const pararDocumento = jest.fn();
  jest.mocked(onSnapshot).mockImplementation(((
    _ref: unknown,
    ok: (s: unknown) => void,
    erro: () => void,
  ) => {
    ok({ data: () => ({ plan: 'founder' }) });
    erro();
    return pararDocumento;
  }) as never);
  jest.mocked(onAuthStateChanged).mockImplementation(((
    _auth: unknown,
    cb: (u: unknown) => void,
  ) => {
    cb({ uid: 'ana' });
    cb(null);
    return jest.fn();
  }) as never);

  observarPlano(aoMudar);

  expect(doc).toHaveBeenCalledWith(undefined, 'entitlements', 'ana');
  expect(aoMudar.mock.calls).toEqual([['founder'], ['free'], ['free']]);
  expect(pararDocumento).toHaveBeenCalled();
});
