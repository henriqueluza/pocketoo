import { Stack } from 'expo-router';
import { TutorialOverlay, TutorialProvider } from '@/features/ajuda';
import { ContainerProvider, createContainer, loadModules } from '@/shared/container';
import { iniciarAppCheck, iniciarCrashlytics } from '@/shared/lib/firebase';
import { I18nProvider } from '@/shared/lib/i18n';
import { SpotlightProvider } from '@/shared/ui/spotlight';
import { ThemeProvider, useAppFonts } from '@/shared/ui/theme';
import { featureContext } from '../featureContext';

// Composition root. O Crashlytics liga antes de tudo, com o filtro de dados pessoais.
iniciarCrashlytics();
// O App Check liga antes de qualquer chamada aos serviços protegidos do Firebase.
iniciarAppCheck();

// Os módulos das features entram por convenção (README, "Adicionar uma feature").
const container = createContainer(loadModules(featureContext));

export default function RootLayout() {
  // As rotas só desenham com as fontes prontas, para o texto não trocar de fonte na frente da usuária.
  if (!useAppFonts()) return null;
  return (
    <I18nProvider>
      <ContainerProvider container={container}>
        <ThemeProvider>
          <SpotlightProvider>
            <TutorialProvider>
              <Stack screenOptions={{ headerShown: false }} />
              <TutorialOverlay />
            </TutorialProvider>
          </SpotlightProvider>
        </ThemeProvider>
      </ContainerProvider>
    </I18nProvider>
  );
}
