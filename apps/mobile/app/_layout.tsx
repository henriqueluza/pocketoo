import { Stack } from 'expo-router';
import { ContainerProvider, createContainer, loadModules } from '@/shared/container';
import { iniciarAppCheck } from '@/shared/lib/firebase';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider } from '@/shared/ui/theme';
import { featureContext } from '../featureContext';

// Composition root. O App Check liga antes de qualquer chamada ao Firebase.
iniciarAppCheck();
// Os módulos das features entram por convenção (README, "Adicionar uma feature").
const container = createContainer(loadModules(featureContext));

export default function RootLayout() {
  return (
    <I18nProvider>
      <ContainerProvider container={container}>
        <ThemeProvider>
          <Stack screenOptions={{ headerShown: false }} />
        </ThemeProvider>
      </ContainerProvider>
    </I18nProvider>
  );
}
