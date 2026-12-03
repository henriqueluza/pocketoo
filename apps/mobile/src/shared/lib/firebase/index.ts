import { getApp } from '@react-native-firebase/app';
import {
  initializeAppCheck,
  ReactNativeFirebaseAppCheckProvider,
} from '@react-native-firebase/app-check';
import { getCrashlytics } from '@react-native-firebase/crashlytics';
import { opcoesDoAppCheck } from './appCheck';
import { instalarFiltroDeErros, type UtilitariosDeErro } from './filtroDeErros';

// Chamado uma vez pelo composition root, antes de qualquer acesso ao Firebase.
export function iniciarFirebase(
  emDesenvolvimento: boolean = __DEV__,
  utilitarios: UtilitariosDeErro = ErrorUtils,
): void {
  initializeAppCheck(getApp(), {
    provider: new ReactNativeFirebaseAppCheckProvider(opcoesDoAppCheck(emDesenvolvimento)),
    isTokenAutoRefreshEnabled: true,
  });

  // Criar o módulo instala o manipulador global do Crashlytics; o filtro entra na frente dele.
  // Com a coleta desligada (builds de desenvolvimento), nada é enviado e o erro segue intacto.
  if (getCrashlytics().isCrashlyticsCollectionEnabled) instalarFiltroDeErros(utilitarios);
}
