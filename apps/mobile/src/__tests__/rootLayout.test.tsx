import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import RootLayout from '../../app/_layout';
import { createToken, useDependency } from '@/shared/container';
import { useTheme } from '@/shared/ui/theme';

// A rota filha (o que o <Slot /> renderiza) usa os três providers do layout raiz.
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
jest.mock('expo-router', () => ({ Slot: () => mockSlot() }));

it('monta i18n em pt-BR e tema no modo Pessoal em volta das rotas', async () => {
  mockSlot.mockReturnValue(<ChildRoute />);
  await render(<RootLayout />);
  expect(screen.getByText('Pocketoo no modo personal')).toBeOnTheScreen();
});

it('monta o container: a rota chega nele, e ele ainda não tem dependência registrada', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  mockSlot.mockReturnValue(<ChildRouteWithDependency />);
  await expect(render(<RootLayout />)).rejects.toThrow('Dependência não registrada: Unregistered');
});
