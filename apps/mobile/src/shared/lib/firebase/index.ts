import { getCrashlytics } from '@react-native-firebase/crashlytics';
import { instalarFiltroDeErros, type UtilitariosDeErro } from './filtroDeErros';

export { iniciarAppCheck } from './appCheck';

// Chamado uma vez pelo composition root. Criar o módulo instala o manipulador global do
// Crashlytics e o filtro entra na frente dele. Com a coleta desligada (desenvolvimento), nada é
// enviado e o erro segue intacto para a tela de erro.
export function iniciarCrashlytics(utilitarios: UtilitariosDeErro = ErrorUtils): void {
  if (getCrashlytics().isCrashlyticsCollectionEnabled) instalarFiltroDeErros(utilitarios);
}
