import { onAuthStateChanged } from '@react-native-firebase/auth';
import { doc, onSnapshot } from '@react-native-firebase/firestore';
import { fetchAndActivate } from '@react-native-firebase/remote-config';
import { carregarFlags, observarPlano } from '../storage/planoFirebase';

const mockRc = { defaultConfig: {} as Record<string, boolean> };
jest.mock('@react-native-firebase/remote-config', () => ({
  getRemoteConfig: () => mockRc,
  fetchAndActivate: jest.fn(),
  getBoolean: (config: typeof mockRc, chave: string) => config.defaultConfig[chave],
}));
jest.mock('@react-native-firebase/auth', () => ({
  getAuth: jest.fn(),
  onAuthStateChanged: jest.fn(),
}));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  doc: jest.fn(),
  onSnapshot: jest.fn(),
}));

it('sem internet, as flags vêm dos padrões embutidos', async () => {
  jest.mocked(fetchAndActivate).mockRejectedValueOnce(new Error('offline'));
  await expect(carregarFlags()).resolves.toEqual({ planos_ativos: false });
});

it('lê entitlements/{uid} da logada e cai para free com erro ou sem sessão', () => {
  const aoMudar = jest.fn();
  const pararDocumento = jest.fn();
  (onSnapshot as jest.Mock).mockImplementation((_, ok, erro) => {
    ok({ data: () => ({ plan: 'founder' }) });
    erro();
    return pararDocumento;
  });
  (onAuthStateChanged as jest.Mock).mockImplementation((_, mudou) => {
    mudou({ uid: 'ana' });
    mudou(null);
  });

  observarPlano(aoMudar);

  expect(doc).toHaveBeenCalledWith(undefined, 'entitlements', 'ana');
  expect(aoMudar.mock.calls).toEqual([['founder'], ['free'], ['free']]);
  expect(pararDocumento).toHaveBeenCalled();
});
