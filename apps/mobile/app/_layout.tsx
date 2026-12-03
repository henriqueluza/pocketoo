import { Stack } from 'expo-router';
import { ContainerProvider, createContainer, loadModules } from '@/shared/container';
import { iniciarFirebase } from '@/shared/lib/firebase';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider } from '@/shared/ui/theme';
import { featureContext } from '../featureContext';

// Composition root. App Check e Crashlytics (com filtro de dados pessoais) ligam antes de tudo.
iniciarFirebase();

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
