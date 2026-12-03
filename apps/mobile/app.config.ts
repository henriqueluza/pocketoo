import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import type { ExpoConfig } from 'expo/config';

const APP_ENVS = ['staging', 'production'];

/**
 * Caminho do `google-services.json` do ambiente pedido em `APP_ENV`.
 * Sem `APP_ENV` não há build nativo (export, testes, doctor) e o retorno é `undefined`.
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
    throw new Error(
      `Configuração do Firebase de ${appEnv} não encontrada em ${file}. ` +
        'O arquivo não fica no git: veja "Configuração do Firebase por ambiente" no README.',
    );
  }
  return file;
}

const config: ExpoConfig = {
  name: 'Pocketoo',
  slug: 'pocketoo',
  scheme: 'pocketoo',
  version: '0.1.0',
  orientation: 'portrait',
  android: {
    googleServicesFile: resolveGoogleServicesFile(process.env, __dirname),
    // Política de privacidade: sem analytics nem identificador de publicidade (Issue #4).
    blockedPermissions: ['com.google.android.gms.permission.AD_ID'],
  },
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
