import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import type { ExpoConfig } from 'expo/config';

const APP_ENVS = ['staging', 'production'];

/**
 * Caminho do `google-services.json` do ambiente pedido em `APP_ENV`.
 * Sem `APP_ENV` não há build nativo (export, testes, doctor) e o retorno é `undefined`.
 * Com `GOOGLE_SERVICES_JSON_ON_EAS=1`, quem só dispara o build (CI) aceita o arquivo ausente;
 * no builder do EAS (`EAS_BUILD=true`) ele continua obrigatório.
 * Fica neste arquivo porque o Expo não resolve import relativo de TypeScript no app config.
 */
export function resolveGoogleServicesFile(
  env: Record<string, string | undefined>,
  projectRoot: string,
  fileExists: (path: string) => boolean = existsSync,
): string | undefined {
  const appEnv = env.APP_ENV;
  if (!appEnv) return undefined;
  if (!APP_ENVS.includes(appEnv)) {
    throw new Error(`APP_ENV inválido: "${appEnv}". Use ${APP_ENVS.join(' ou ')}.`);
  }
  const file = env.GOOGLE_SERVICES_JSON || resolve(projectRoot, `google-services.${appEnv}.json`);
  if (!fileExists(file)) {
    if (env.GOOGLE_SERVICES_JSON_ON_EAS === '1' && env.EAS_BUILD !== 'true') return undefined;
    throw new Error(
      `Configuração do Firebase de ${appEnv} não encontrada em ${file}. ` +
        'O arquivo não fica no git: veja "Configuração do Firebase por ambiente" no README.',
    );
  }
  return file;
}

// ID do projeto no EAS: quem dispara o build define `EAS_PROJECT_ID`; o builder do EAS,
// `EAS_BUILD_PROJECT_ID`.
const easProjectId = process.env.EAS_PROJECT_ID || process.env.EAS_BUILD_PROJECT_ID;

const config: ExpoConfig = {
  name: 'Pocketoo',
  slug: 'pocketoo',
  scheme: 'pocketoo',
  version: '0.1.0',
  orientation: 'portrait',
  android: {
    package: 'com.pocketoo.app',
    googleServicesFile: resolveGoogleServicesFile(process.env, __dirname),
    // Política de privacidade: sem analytics nem identificador de publicidade (Issue #4).
    blockedPermissions: ['com.google.android.gms.permission.AD_ID'],
  },
  extra: easProjectId ? { eas: { projectId: easProjectId } } : {},
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-local-authentication',
    'expo-notifications',
    '@react-native-firebase/app',
    '@react-native-firebase/auth',
    '@react-native-firebase/app-check',
    '@react-native-firebase/crashlytics',
    '@react-native-firebase/messaging',
  ],
};

export default config;
