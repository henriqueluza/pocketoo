import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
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
const mockUseFonts = jest.fn<[boolean, Error | null], [object]>(() => [true, null]);
jest.mock('expo-font', () => ({ useFonts: (files: object) => mockUseFonts(files) }));
jest.mock('../../featureContext', () => jest.requireActual('./featureContextForJest'));
jest.mock('@/features/auth', () => ({
  AppLock: ({ children }: { children: ReactNode }) => mockAppLock(children),
}));
const mockAppLock = jest.fn((children: ReactNode) => children);
jest.mock('@/shared/lib/firebase', () => ({
  iniciarAppCheck: jest.fn(),
  iniciarCrashlytics: jest.fn(),
}));

it('monta i18n em pt-BR e tema no modo Pessoal em volta das rotas', async () => {
  mockSlot.mockReturnValue(<ChildRoute />);
  await render(<RootLayout />);
  expect(screen.getByText('Pocketoo no modo personal')).toBeOnTheScreen();
});

it('carrega a Inter e a Nunito com expo-font e segura as rotas até ficarem prontas', async () => {
  mockSlot.mockReturnValue(<ChildRoute />);
  mockUseFonts.mockReturnValueOnce([false, null]);
  await render(<RootLayout />);
  expect(screen.queryByText(/Pocketoo/)).not.toBeOnTheScreen();
  expect(Object.keys(mockUseFonts.mock.lastCall![0])).toEqual([
    'Inter_400Regular',
    'Inter_500Medium',
    'Inter_600SemiBold',
    'Inter_700Bold',
    'Nunito_700Bold',
  ]);
});

it('mostra as rotas mesmo se o carregamento das fontes falhar', async () => {
  mockSlot.mockReturnValue(<ChildRoute />);
  mockUseFonts.mockReturnValueOnce([false, new Error('arquivo ausente')]);
  await render(<RootLayout />);
  expect(screen.getByText('Pocketoo no modo personal')).toBeOnTheScreen();
});

it('põe as rotas atrás do bloqueio do app', async () => {
  mockSlot.mockReturnValue(<ChildRoute />);
  await render(<RootLayout />);
  expect(mockAppLock).toHaveBeenCalled();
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
