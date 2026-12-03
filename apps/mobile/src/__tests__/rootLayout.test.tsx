import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import RootLayout from '../../app/_layout';
import { createToken, useDependency } from '@/shared/container';
import { useTheme } from '@/shared/ui/theme';
import { i18n } from '@/shared/lib/i18n';
import { iniciarAppCheck, iniciarCrashlytics } from '@/shared/lib/firebase';

// A rota filha (o que o <Stack /> renderiza) usa os três providers do layout raiz.
function ChildRoute() {
  const { t } = useTranslation();
  const { mode } = useTheme();
  return <Text>{`${t('appName')} no modo ${mode}`}</Text>;
}

const UNREGISTERED = createToken<string>('Unregistered');
function ChildRouteWithDependency() {
  return <Text>{useDependency(UNREGISTERED)}</Text>;
}

const mockSlot = jest.fn();
jest.mock('expo-router', () => ({ Stack: () => mockSlot() }));
jest.mock('../../featureContext', () => jest.requireActual('./featureContextForJest'));
jest.mock('@/shared/lib/firebase', () => ({
  iniciarAppCheck: jest.fn(),
  iniciarCrashlytics: jest.fn(),
}));

it('monta i18n em pt-BR e tema no modo Pessoal em volta das rotas', async () => {
  mockSlot.mockReturnValue(<ChildRoute />);
  await render(<RootLayout />);
  expect(screen.getByText('Pocketoo no modo personal')).toBeOnTheScreen();
});

it('liga o Crashlytics com o filtro uma vez ao carregar', () => {
  expect(iniciarCrashlytics).toHaveBeenCalledTimes(1);
});

it('liga o App Check uma vez ao carregar', () => {
  expect(iniciarAppCheck).toHaveBeenCalledTimes(1);
});

it('carrega os módulos das features ao montar o layout', () => {
  expect(i18n.hasResourceBundle('pt-BR', 'planos')).toBe(true);
});

it('monta o container: a rota chega nele, e chave sem registro falha', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockSlot.mockReturnValue(<ChildRouteWithDependency />);
  await expect(render(<RootLayout />)).rejects.toThrow('Dependência não registrada: Unregistered');
});
