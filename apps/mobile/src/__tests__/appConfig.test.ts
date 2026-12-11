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

  it('aceita o arquivo ausente em quem só dispara o build no EAS', () => {
    const env = { APP_ENV: 'staging', GOOGLE_SERVICES_JSON_ON_EAS: '1' };
    expect(resolveGoogleServicesFile(env, root, missing)).toBeUndefined();
  });

  it('exige o arquivo no builder do EAS mesmo com GOOGLE_SERVICES_JSON_ON_EAS', () => {
    const env = { APP_ENV: 'staging', GOOGLE_SERVICES_JSON_ON_EAS: '1', EAS_BUILD: 'true' };
    expect(() => resolveGoogleServicesFile(env, root, missing)).toThrow(/não encontrada/);
  });

  it('define o pacote Android', () => {
    expect(config.android?.package).toBe('com.pocketoo.app');
  });

  it('recusa um APP_ENV desconhecido', () => {
    expect(() => resolveGoogleServicesFile({ APP_ENV: 'prod' }, root, exists)).toThrow(
      'APP_ENV inválido: "prod". Use staging ou production.',
    );
  });
});

it('sem analytics nem AD_ID: permissão bloqueada e analytics (peer do remote-config) fora do build', () => {
  expect(config.android?.blockedPermissions).toContain('com.google.android.gms.permission.AD_ID');
  const pacote = jest.requireActual<{
    dependencies: Record<string, string>;
    expo: { autolinking: { exclude: string[] } };
  }>('../../package.json');
  expect(Object.keys(pacote.dependencies).filter((d) => /analytics/i.test(d))).toEqual([]);
  expect(pacote.expo.autolinking.exclude).toContain('@react-native-firebase/analytics');
});
