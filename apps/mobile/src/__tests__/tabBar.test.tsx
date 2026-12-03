import path from 'node:path';
import { act } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';

jest.mock('../../featureContext', () => jest.requireActual('./featureContextForJest'));

const appDir = path.resolve(__dirname, '../../app');
const open = (initialUrl = '/') => renderRouter(appDir, { initialUrl });

const TABS = [
  ['Início', '/', 'Início — Pessoal'],
  ['Cartões', '/cards', 'Cartões e contas'],
  ['Resumos', '/summaries', 'Resumo da semana'],
  ['Mais', '/more', 'Mais'],
] as const;

it('mostra 4 abas, na ordem do design, com o botão central no meio', async () => {
  await open();
  const buttons = screen.getAllByRole(/^(tab|button)$/);
  expect(buttons.map((button) => button.props.accessibilityLabel)).toEqual([
    'Início',
    'Cartões',
    'Registrar gasto',
    'Resumos',
    'Mais',
  ]);
  expect(screen.getAllByRole('tab')).toHaveLength(4);
});

it.each(TABS)('a aba %s abre %s e fica marcada', async (label, pathname, name) => {
  const app = await open(pathname === '/' ? '/more' : '/');
  await fireEvent.press(screen.getByRole('tab', { name: label }));
  expect(app.getPathname()).toBe(pathname);
  expect(screen.getByRole('heading', { name })).toBeOnTheScreen();
  expect(screen.getByRole('tab', { name: label })).toBeSelected();
  expect(screen.getAllByRole('tab', { selected: true })).toHaveLength(1);
});

it('o botão central abre o registro de gasto', async () => {
  const app = await open();
  await fireEvent.press(screen.getByRole('button', { name: 'Registrar gasto' }));
  expect(app.getPathname()).toBe('/transactions/new');
  expect(screen.getByRole('heading', { name: 'Registrar gasto' })).toBeOnTheScreen();
});
