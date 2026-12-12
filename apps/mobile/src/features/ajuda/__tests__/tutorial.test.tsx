import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { getItemAsync, setItemAsync } from 'expo-secure-store';
import { AccessibilityInfo, Text } from 'react-native';
import { AjudaScreen, TutorialOverlay, TutorialProvider, useTutorial } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { SpotlightProvider, SpotlightTarget } from '@/shared/ui/spotlight';
import { ThemeProvider } from '@/shared/ui/theme';
import '../register';

jest.mock('expo-router', () => ({
  router: { navigate: jest.fn(), push: jest.fn(), back: jest.fn() },
}));
jest.mock('expo-secure-store', () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }));

function Iniciar({ soUmaVez }: { soUmaVez?: boolean }) {
  const { iniciar } = useTutorial();
  return <Text onPress={() => void iniciar({ soUmaVez })}>iniciar</Text>;
}

const show = (children = <Iniciar />) =>
  render(
    <I18nProvider>
      <ThemeProvider>
        <SpotlightProvider>
          <TutorialProvider>
            <SpotlightTarget id="espacos">
              <Text>alvo</Text>
            </SpotlightTarget>
            {children}
            <TutorialOverlay />
          </TutorialProvider>
        </SpotlightProvider>
      </ThemeProvider>
    </I18nProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(AccessibilityInfo, 'setAccessibilityFocus').mockImplementation(() => {});
});

it('percorre os 5 passos, navega para a tela de cada um e conclui marcando como visto', async () => {
  await show();
  expect(screen.queryByText('Passo 1 de 5')).toBeNull();
  await fireEvent.press(screen.getByText('iniciar'));
  expect(await screen.findByText('Passo 1 de 5')).toBeOnTheScreen();
  for (const n of [2, 3, 4, 5]) {
    await fireEvent.press(screen.getByRole('button', { name: 'Próximo' }));
    expect(await screen.findByText(`Passo ${n} de 5`)).toBeOnTheScreen();
  }
  expect(router.navigate).toHaveBeenLastCalledWith('/summaries');
  await fireEvent.press(screen.getByRole('button', { name: 'Concluir' }));
  expect(screen.queryByText(/Passo \d de 5/)).toBeNull();
  expect(setItemAsync).toHaveBeenCalledWith('tutorial_visto', '1');
});

it('pode ser pulado, e isso conta como visto', async () => {
  await show();
  await fireEvent.press(screen.getByText('iniciar'));
  await fireEvent.press(await screen.findByRole('link', { name: 'Pular tutorial' }));
  expect(screen.queryByText(/Passo \d de 5/)).toBeNull();
  expect(setItemAsync).toHaveBeenCalledTimes(1);
});

it('o foco do leitor de tela vai para o balão do passo', async () => {
  await show();
  await fireEvent.press(screen.getByText('iniciar'));
  await screen.findByText('Passo 1 de 5');
  await act(async () => {});
  expect(screen.getByLabelText('Passo 1 de 5')).toBeOnTheScreen();
});

it('na primeira vez roda; se já foi visto, não abre', async () => {
  (getItemAsync as jest.Mock).mockResolvedValueOnce(null).mockResolvedValueOnce('1');
  await show(<Iniciar soUmaVez />);
  await fireEvent.press(screen.getByText('iniciar'));
  expect(await screen.findByText('Passo 1 de 5')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('link', { name: 'Pular tutorial' }));
  await fireEvent.press(screen.getByText('iniciar'));
  await act(async () => {});
  expect(screen.queryByText('Passo 1 de 5')).toBeNull();
});

describe('Ajuda', () => {
  it('lista os 5 temas da captura 17 com texto curto e abre a tela de cada um', async () => {
    await show(<AjudaScreen />);
    expect(screen.getByText('Como funciona')).toBeOnTheScreen();
    const nomes = [
      'Registrar por texto e por voz',
      'Limites e alertas',
      'Pessoal e empresa',
      'Cartão, fatura e parcelas',
      'Importar uma planilha',
    ];
    for (const nome of nomes)
      expect(screen.getByRole('button', { name: new RegExp(`^${nome},`) })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /^Limites e alertas/ }));
    expect(router.push).toHaveBeenCalledWith('/limits');
  });

  it('refaz o tutorial a partir do link, sempre', async () => {
    (getItemAsync as jest.Mock).mockResolvedValue('1');
    await show(<AjudaScreen />);
    await fireEvent.press(screen.getByRole('link', { name: 'Refazer o tutorial' }));
    expect(await screen.findByText('Passo 1 de 5')).toBeOnTheScreen();
  });
});
