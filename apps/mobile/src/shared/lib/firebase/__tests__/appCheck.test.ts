import { initializeAppCheck } from '@react-native-firebase/app-check';
import { iniciarAppCheck } from '../appCheck';

jest.mock('@react-native-firebase/app', () => ({ getApp: () => 'app' }));
jest.mock('@react-native-firebase/app-check', () => ({
  initializeAppCheck: jest.fn(),
  ReactNativeFirebaseAppCheckProvider: function (this: object, providerOptions: unknown) {
    Object.assign(this, { providerOptions });
  },
}));

// Igualdade exata: um `debugToken` nas opções faria o teste falhar.
const opcoes = (provider: string) => ({
  provider: { providerOptions: { android: { provider } } },
  isTokenAutoRefreshEnabled: true,
});

it('usa o Play Integrity em staging e produção, com renovação automática do token', () => {
  iniciarAppCheck(false);
  expect(initializeAppCheck).toHaveBeenLastCalledWith('app', opcoes('playIntegrity'));
});

it('usa o provedor de depuração só em desenvolvimento, sem token no código', () => {
  iniciarAppCheck(true);
  expect(initializeAppCheck).toHaveBeenLastCalledWith('app', opcoes('debug'));
});
