import config, { resolveGoogleServicesFile } from '../../app.config';

const root = '/repo/apps/mobile';
const exists = () => true;
const missing = () => false;

describe('resolveGoogleServicesFile', () => {
  it('não exige o arquivo sem APP_ENV (export, testes)', () => {
    expect(resolveGoogleServicesFile({}, root, missing)).toBeUndefined();
    expect(config.android?.googleServicesFile).toBeUndefined();
  });

  it.each(['staging', 'production'])('usa o arquivo de %s na raiz do app', (appEnv) => {
    expect(resolveGoogleServicesFile({ APP_ENV: appEnv }, root, exists)).toBe(
      `${root}/google-services.${appEnv}.json`,
    );
  });

  it('prefere o caminho de GOOGLE_SERVICES_JSON (variável de arquivo do EAS)', () => {
    const env = { APP_ENV: 'staging', GOOGLE_SERVICES_JSON: '/eas/secrets/gs.json' };
    expect(resolveGoogleServicesFile(env, root, exists)).toBe('/eas/secrets/gs.json');
  });

  it('falha com mensagem clara quando o arquivo do ambiente falta', () => {
    expect(() => resolveGoogleServicesFile({ APP_ENV: 'production' }, root, missing)).toThrow(
      /Configuração do Firebase de production não encontrada em .*google-services\.production\.json.*README/,
    );
  });

  it('recusa um APP_ENV desconhecido', () => {
    expect(() => resolveGoogleServicesFile({ APP_ENV: 'prod' }, root, exists)).toThrow(
      'APP_ENV inválido: "prod". Use staging ou production.',
    );
  });
});

describe('sem analytics nem identificador de publicidade', () => {
  it('bloqueia a permissão AD_ID no manifesto', () => {
    expect(config.android?.blockedPermissions).toContain('com.google.android.gms.permission.AD_ID');
  });

  it('não depende do Google Analytics e o tira do autolinking', () => {
    // O `@react-native-firebase/remote-config` traz o analytics como peer dependency; sem a
    // exclusão, o módulo nativo entraria no build e coletaria dados sozinho.
    const pacote = jest.requireActual<{
      dependencies: Record<string, string>;
      expo: { autolinking: { exclude: string[] } };
    }>('../../package.json');
    expect(Object.keys(pacote.dependencies).filter((d) => /analytics/i.test(d))).toEqual([]);
    expect(pacote.expo.autolinking.exclude).toContain('@react-native-firebase/analytics');
  });
});
