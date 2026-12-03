import type { ReactNativeFirebaseAppCheckProviderOptionsMap } from '@react-native-firebase/app-check';

// Play Integrity nos builds de staging e produção (release); provedor de depuração só no dev
// client (`__DEV__`). O token de depuração nunca passa por aqui: o SDK gera um e mostra no logcat,
// ou lê `FIREBASE_APP_CHECK_DEBUG_TOKEN` do ambiente na hora do build (README, "App Check").
export function opcoesDoAppCheck(
  emDesenvolvimento: boolean,
): ReactNativeFirebaseAppCheckProviderOptionsMap {
  return { android: { provider: emDesenvolvimento ? 'debug' : 'playIntegrity' } };
}
