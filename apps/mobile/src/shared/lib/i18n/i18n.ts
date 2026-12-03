import { createInstance, type ResourceLanguage } from 'i18next';
import { initReactI18next } from 'react-i18next';
import common from './locales/pt-BR/common.json';

/** Idiomas do app. Um idioma novo entra aqui e o tipo cobra a tradução dele em cada namespace. */
export const LANGUAGES = ['pt-BR'] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = 'pt-BR';

export const i18n = createInstance();

// Com os recursos embutidos e `initAsync: false`, a instância já sai pronta desta chamada.
void i18n.use(initReactI18next).init({
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: LANGUAGES,
  ns: ['common'],
  defaultNS: 'common',
  resources: { 'pt-BR': { common } },
  interpolation: { escapeValue: false }, // o React Native não interpreta HTML
  initAsync: false,
});

/** Acrescenta o namespace de uma feature, com a tradução de cada idioma do app. */
export function addNamespace(namespace: string, bundles: Record<Language, ResourceLanguage>): void {
  if (i18n.hasResourceBundle(DEFAULT_LANGUAGE, namespace))
    throw new Error(`Namespace de i18n já registrado: ${namespace}`);
  for (const language of LANGUAGES) i18n.addResourceBundle(language, namespace, bundles[language]);
}
