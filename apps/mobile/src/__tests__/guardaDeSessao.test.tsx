// Teste de navegação do critério "sem sessão, qualquer rota leva à tela 09", com o layout raiz real.
import { Text } from 'react-native';
import { act, renderRouter, screen } from 'expo-router/testing-library';
import RootLayout from '../../app/_layout';
import type { Sessao } from '@/features/auth';
import { observarSessao } from '@/features/auth/storage/sessaoFirebase';

jest.mock('@/features/auth/storage/sessaoFirebase', () => ({ observarSessao: jest.fn() }));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('../../featureContext', () => jest.requireActual('./featureContextForJest'));
jest.mock('@/shared/lib/firebase', () => ({
  iniciarAppCheck: jest.fn(),
  iniciarCrashlytics: jest.fn(),
}));

let avisar: (sessao: Sessao | null) => void = () => {};
beforeEach(() => {
  jest.mocked(observarSessao).mockImplementation((aoMudar) => {
    avisar = aoMudar;
    return jest.fn();
  });
});

const tela = (nome: string) => () => <Text>{nome}</Text>;
const rotas = {
  _layout: RootLayout,
  index: tela('Início'),
  'cards/new': tela('Novo cartão'),
  'settings/data': tela('Seus dados'),
  'auth/unlock': tela('Desbloqueio'),
  'auth/welcome': tela('Boas-vindas'),
  'auth/sign-up': tela('Criar conta'),
};

async function abrir(rota: string, sessao: Sessao | null) {
  await renderRouter(rotas, { initialUrl: rota });
  await act(async () => avisar(sessao));
}

it.each(['/', '/cards/new', '/settings/data', '/auth/unlock'])(
  'sem sessão, %s leva à tela 09',
  async (rota) => {
    await abrir(rota, null);
    expect(screen).toHavePathname('/auth/welcome');
    expect(screen.getByText('Boas-vindas')).toBeOnTheScreen();
  },
);

it('sem sessão, criar conta continua aberta', async () => {
  await abrir('/auth/sign-up', null);
  expect(screen).toHavePathname('/auth/sign-up');
});

it('com sessão, a rota pedida abre', async () => {
  await abrir('/cards/new', { uid: 'ana', provedor: 'email' });
  expect(screen).toHavePathname('/cards/new');
  expect(screen.getByText('Novo cartão')).toBeOnTheScreen();
});

it('ao sair, volta à tela 09', async () => {
  await abrir('/cards/new', { uid: 'ana', provedor: 'email' });
  await act(async () => avisar(null));
  expect(screen).toHavePathname('/auth/welcome');
});

it('nada aparece antes de a sessão ser conferida', async () => {
  await renderRouter(rotas, { initialUrl: '/cards/new' });
  expect(screen.queryByText('Novo cartão')).not.toBeOnTheScreen();
});
