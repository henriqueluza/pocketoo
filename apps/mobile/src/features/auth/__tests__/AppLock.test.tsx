import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import { AppState, Text, type AppStateEvent } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppLock } from '..';
import { ThemeProvider } from '@/shared/ui/theme';
import '../register';

jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));
const level = jest.mocked(LocalAuthentication.getEnrolledLevelAsync);
const auth = jest.mocked(LocalAuthentication.authenticateAsync);
const CANCEL = { success: false, error: 'user_cancel' } as const;

let emit: (event: AppStateEvent, state?: string) => Promise<void>;
beforeEach(() => {
  jest.clearAllMocks();
  level.mockResolvedValue(LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG);
  auth.mockResolvedValue({ success: true });
  // O mock do React Native traz `currentState` como função; o app abre em primeiro plano.
  Object.defineProperty(AppState, 'currentState', { value: 'active', configurable: true });
  const handlers = new Map<AppStateEvent, (state?: string) => void>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, handler) => {
    handlers.set(event, handler as (state?: string) => void);
    return { remove: jest.fn() };
  });
  emit = (event, state) => act(async () => handlers.get(event)!(state));
});

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, right: 0, bottom: 0, left: 0 },
};
const show = async () => {
  await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ThemeProvider>
        <AppLock>
          <Text>R$ 1.234,56</Text>
        </AppLock>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  await act(async () => {}); // a resposta do sistema chega numa promessa
};
const locked = () => screen.queryByRole('heading', { name: 'Oi de novo' }) !== null;
const valueVisible = () => screen.queryByText('R$ 1.234,56') !== null;

it('ao abrir, pede a digital ou o PIN e esconde os valores até liberar', async () => {
  auth.mockResolvedValueOnce(CANCEL);
  await show();
  expect(auth).toHaveBeenCalledWith({ promptMessage: 'Abrir o Pocketoo' });
  expect([locked(), valueVisible()]).toEqual([true, false]);

  await fireEvent.press(screen.getByRole('link', { name: 'Usar o PIN do celular' }));
  await waitFor(() => expect([locked(), valueVisible()]).toEqual([false, true]));
});

it('volta a pedir depois de 1 minuto em segundo plano, e não antes', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(0);
  await show();
  await emit('change', 'background');
  now.mockReturnValue(59_999);
  await emit('change', 'active');
  expect([auth.mock.calls.length, locked()]).toEqual([1, false]);

  await emit('change', 'background');
  now.mockReturnValue(59_999 + 60_000);
  auth.mockResolvedValueOnce(CANCEL);
  await emit('change', 'active');
  expect([auth.mock.calls.length, locked(), valueVisible()]).toEqual([2, true, false]);
});

it.each([
  ['change', 'inactive', 'change', 'active'],
  ['blur', undefined, 'focus', undefined],
] as const)(
  'fora de primeiro plano (%s %s) cobre os valores, também na miniatura de recentes',
  async (hide, hideState, reveal, revealState) => {
    await show();
    await emit(hide, hideState);
    expect(screen.getByTestId('privacy-cover')).toBeOnTheScreen();
    expect(valueVisible()).toBe(false);
    await emit(reveal, revealState);
    expect(screen.queryByTestId('privacy-cover')).not.toBeOnTheScreen();
    expect(valueVisible()).toBe(true);
  },
);

it('celular sem bloqueio: avisa e deixa seguir', async () => {
  level.mockResolvedValue(LocalAuthentication.SecurityLevel.NONE);
  await show();
  expect(auth).not.toHaveBeenCalled();
  expect(screen.getByText(/sem bloqueio de tela/)).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar sem bloqueio' }));
  expect(valueVisible()).toBe(true);
});

it('erro do sistema mantém o app bloqueado', async () => {
  level.mockRejectedValue(new Error('indisponível'));
  await show();
  await fireEvent.press(screen.getByRole('button', { name: 'Desbloquear com a digital' }));
  await act(async () => {});
  expect([locked(), valueVisible()]).toEqual([true, false]);
});
