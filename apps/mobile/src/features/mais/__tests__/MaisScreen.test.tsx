import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MaisScreen } from '../ui/MaisScreen';
import '../register';
import { ThemeProvider } from '@/shared/ui/theme';
import '@/shared/lib/i18n';

const metrics = {
  frame: { x: 0, y: 0, width: 400, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const conta = { nome: 'Fabiana', email: 'fabiana@exemplo.com', temEmpresa: false };

const show = async (props: Partial<Parameters<typeof MaisScreen>[0]> = {}) => {
  const onAbrir = jest.fn();
  const onSair = jest.fn();
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider>
        <MaisScreen conta={conta} onAbrir={onAbrir} onSair={onSair} {...props} />
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return { onAbrir, onSair };
};

it('mostra nome, e-mail e os três grupos', async () => {
  await show();
  expect(screen.getByText('Fabiana')).toBeOnTheScreen();
  expect(screen.getByText('fabiana@exemplo.com')).toBeOnTheScreen();
  for (const grupo of ['Organizar', 'App', 'Privacidade'])
    expect(screen.getByText(grupo)).toBeOnTheScreen();
});

it('cada item leva à rota dele', async () => {
  const { onAbrir } = await show();
  await fireEvent.press(screen.getByRole('button', { name: 'Categorias' }));
  expect(onAbrir).toHaveBeenCalledWith('/workspaces/categories');
});

it('esconde Eventos da empresa sem espaço Empresa e mostra com ele', async () => {
  await show();
  expect(screen.queryByText('Eventos da empresa')).toBeNull();
  await screen.unmount();
  await show({ conta: { ...conta, temEmpresa: true } });
  expect(screen.getByText('Eventos da empresa')).toBeOnTheScreen();
});

it('sair pede confirmação antes de sair', async () => {
  const alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const { onSair } = await show();
  await fireEvent.press(screen.getByRole('link', { name: 'Sair' }));
  expect(onSair).not.toHaveBeenCalled();
  const botoes = alerta.mock.calls[0]?.[2] ?? [];
  botoes.find((b) => b.text === 'Sair')?.onPress?.();
  expect(onSair).toHaveBeenCalledTimes(1);
});
