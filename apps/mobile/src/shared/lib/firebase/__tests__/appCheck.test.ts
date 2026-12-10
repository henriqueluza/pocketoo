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
it.each([
  ['staging e produção (release)', 'playIntegrity', false],
  ['desenvolvimento', 'debug', true],
])('%s usa o provedor %s, sem token de depuração no código', (_, provider, emDesenvolvimento) => {
  iniciarAppCheck(emDesenvolvimento);
  expect(initializeAppCheck).toHaveBeenLastCalledWith('app', {
    provider: { providerOptions: { android: { provider } } },
    isTokenAutoRefreshEnabled: true,
  });
});
