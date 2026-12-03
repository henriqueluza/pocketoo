import { initializeAppCheck } from '@react-native-firebase/app-check';
import { getCrashlytics } from '@react-native-firebase/crashlytics';
import { iniciarFirebase } from '..';
import { opcoesDoAppCheck } from '../appCheck';
import { MENSAGEM_REMOVIDA } from '../filtroDeErros';

jest.mock('@react-native-firebase/app', () => ({ getApp: () => 'app' }));
jest.mock('@react-native-firebase/app-check', () => ({
  initializeAppCheck: jest.fn(),
  ReactNativeFirebaseAppCheckProvider: function (this: object, providerOptions: unknown) {
    Object.assign(this, { providerOptions });
  },
}));
jest.mock('@react-native-firebase/crashlytics', () => ({ getCrashlytics: jest.fn() }));

function utilitariosFalsos() {
  const anterior = jest.fn();
  const u = { atual: anterior, anterior };
  return {
    u,
    utilitarios: {
      getGlobalHandler: () => u.atual,
      setGlobalHandler: (novo: typeof anterior) => {
        u.atual = novo;
      },
    },
  };
}

describe('opcoesDoAppCheck', () => {
  it('usa Play Integrity em staging e produção (builds release)', () => {
    expect(opcoesDoAppCheck(false)).toEqual({ android: { provider: 'playIntegrity' } });
  });

  it('usa o provedor de depuração só em desenvolvimento, sem token no código', () => {
    const opcoes = opcoesDoAppCheck(true);
    expect(opcoes).toEqual({ android: { provider: 'debug' } });
    expect(opcoes.android).not.toHaveProperty('debugToken');
  });
});

describe('iniciarFirebase', () => {
  beforeEach(() => jest.clearAllMocks());

  it('liga o App Check com renovação automática do token', () => {
    jest.mocked(getCrashlytics).mockReturnValue({ isCrashlyticsCollectionEnabled: false } as never);
    iniciarFirebase(false, utilitariosFalsos().utilitarios);
    expect(initializeAppCheck).toHaveBeenCalledWith('app', {
      provider: { providerOptions: { android: { provider: 'playIntegrity' } } },
      isTokenAutoRefreshEnabled: true,
    });
  });

  it('com a coleta ligada, o Crashlytics só recebe o erro filtrado', () => {
    jest.mocked(getCrashlytics).mockReturnValue({ isCrashlyticsCollectionEnabled: true } as never);
    const { u, utilitarios } = utilitariosFalsos();
    iniciarFirebase(false, utilitarios);
    u.atual(new Error('R$ 50,00 de ana@exemplo.com'), false);
    expect(u.anterior.mock.calls[0][0].message).toBe(MENSAGEM_REMOVIDA);
  });

  it('com a coleta desligada (desenvolvimento), não troca o manipulador', () => {
    jest.mocked(getCrashlytics).mockReturnValue({ isCrashlyticsCollectionEnabled: false } as never);
    const { u, utilitarios } = utilitariosFalsos();
    iniciarFirebase(true, utilitarios);
    expect(u.atual).toBe(u.anterior);
  });
});
