import { initializeAppCheck } from '@react-native-firebase/app-check';
import { iniciarAppCheck } from '../appCheck';

jest.mock('@react-native-firebase/app', () => ({ getApp: () => 'app' }));
jest.mock('@react-native-firebase/app-check', () => ({
  initializeAppCheck: jest.fn(),
  ReactNativeFirebaseAppCheckProvider: function (this: object, providerOptions: unknown) {
    Object.assign(this, { providerOptions });
  },
}));

const opcoesDaUltimaChamada = () => jest.mocked(initializeAppCheck).mock.lastCall?.[1];

it('usa o Play Integrity em staging e produção, com renovação automática do token', () => {
  iniciarAppCheck(false);
  expect(initializeAppCheck).toHaveBeenCalledWith('app', {
    provider: { providerOptions: { android: { provider: 'playIntegrity' } } },
    isTokenAutoRefreshEnabled: true,
  });
});

it('usa o provedor de depuração só em desenvolvimento, sem token no código', () => {
  iniciarAppCheck(true);
  expect(opcoesDaUltimaChamada()?.provider).toEqual({
    providerOptions: { android: { provider: 'debug' } },
  });
  expect(JSON.stringify(opcoesDaUltimaChamada())).not.toMatch(/debugToken/);
});
