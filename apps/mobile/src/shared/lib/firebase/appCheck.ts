import { getApp } from '@react-native-firebase/app';
import {
  initializeAppCheck,
  ReactNativeFirebaseAppCheckProvider,
} from '@react-native-firebase/app-check';

// Chamado uma vez pelo composition root. Builds de release (staging e produção) usam o Play
// Integrity; o provedor de depuração só vale em desenvolvimento. O token de depuração nunca passa
// pelo JS: o SDK gera um no logcat ou o build lê FIREBASE_APP_CHECK_DEBUG_TOKEN do ambiente.
export function iniciarAppCheck(emDesenvolvimento: boolean = __DEV__): void {
  const provider = new ReactNativeFirebaseAppCheckProvider({
    android: { provider: emDesenvolvimento ? 'debug' : 'playIntegrity' },
  });
  initializeAppCheck(getApp(), { provider, isTokenAutoRefreshEnabled: true });
}
