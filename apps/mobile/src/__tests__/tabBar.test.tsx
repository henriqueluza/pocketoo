import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import TabsLayout from '../../app/(tabs)/_layout';
import RootLayout from '../../app/_layout';
import { emptyScreen } from '@/shared/ui/screen';
import { themes } from '@/shared/ui/theme';

jest.mock('../../featureContext', () => jest.requireActual('./featureContextForJest'));
// O bloqueio do app tem teste próprio (features/auth); aqui as rotas aparecem direto.
jest.mock('@/features/auth', () => ({
  AppLock: ({ children }: { children: unknown }) => children,
}));
jest.mock('@/shared/lib/firebase', () => ({
  iniciarAppCheck: jest.fn(),
  iniciarCrashlytics: jest.fn(),
}));

// Layouts reais e telas de mentira: a barra não depende do conteúdo que as features vão criar.
const app = {
  _layout: RootLayout,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': emptyScreen('tela inicial'),
  '(tabs)/cards': emptyScreen('tela cards'),
  '(tabs)/summaries': emptyScreen('tela summaries'),
  '(tabs)/more': emptyScreen('tela more'),
  'transactions/new': emptyScreen('tela de registro'),
};
const open = (initialUrl = '/') => renderRouter(app, { initialUrl });

const TABS = [
  ['Início', '/', 'tela inicial'],
  ['Cartões', '/cards', 'tela cards'],
  ['Resumos', '/summaries', 'tela summaries'],
  ['Mais', '/more', 'tela more'],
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
  expect(screen.getByRole('heading', { name: 'tela de registro' })).toBeOnTheScreen();
});

it('a barra não tem cor literal e pinta com os tokens do tema', async () => {
  const source = readFileSync(resolve(__dirname, '../shared/ui/navigation/TabBar.tsx'), 'utf8');
  expect(source).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);

  await open();
  const { color } = themes.personal;
  expect(screen.getByRole('tab', { name: 'Início' }).parent).toHaveStyle({
    backgroundColor: color.bg,
    borderTopColor: color.navBorder,
  });
  expect(screen.getByRole('button', { name: 'Registrar gasto' })).toHaveStyle({
    backgroundColor: color.accent,
  });
  expect(screen.getByText('Início')).toHaveStyle({ color: color.text });
  expect(screen.getByText('Mais')).toHaveStyle({ color: color.muted });
});
