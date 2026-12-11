import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { createContainer, loadModules } from '@/shared/container';
import { DEFAULT_LANGUAGE, i18n } from '@/shared/lib/i18n';
import { featureContext } from './featureContextForJest';

const featuresDir = path.resolve(__dirname, '../features');
const features = readdirSync(featuresDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

// Features previstas no ADR-0001; `planos` veio da #68.
const FROM_ADR = [
  'auth',
  'workspaces',
  'transactions',
  'cards',
  'recurring',
  'debts',
  'limits',
  'quick-entry',
  'onboarding',
  'summaries',
  'import',
  'settings',
];

it('tem uma pasta para cada feature do ADR', () => {
  expect(features).toEqual(expect.arrayContaining(FROM_ADR));
});

it('encontra por convenção o módulo de registro de todas as pastas de feature', () => {
  expect([...featureContext.keys()].sort()).toEqual(features.map((f) => `./${f}/register.ts`));
});

it('carrega os módulos juntos, e cada feature entra com o namespace do nome da pasta', () => {
  createContainer(loadModules(featureContext));
  for (const feature of features) {
    expect(existsSync(path.join(featuresDir, feature, 'locales/pt-BR.json'))).toBe(true);
    expect(i18n.hasResourceBundle(DEFAULT_LANGUAGE, feature)).toBe(true);
  }
});
