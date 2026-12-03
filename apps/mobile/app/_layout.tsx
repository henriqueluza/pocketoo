import { Slot } from 'expo-router';
import { ContainerProvider, createContainer } from '@/shared/container';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider } from '@/shared/ui/theme';

// Composition root. Os módulos de registro das features entram aqui (README, "Composition root").
const container = createContainer();

export default function RootLayout() {
  return (
    <I18nProvider>
      <ContainerProvider container={container}>
        <ThemeProvider>
          <Slot />
        </ThemeProvider>
      </ContainerProvider>
    </I18nProvider>
  );
}
