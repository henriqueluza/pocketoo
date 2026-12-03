import { defineConfig, globalIgnores } from 'eslint/config';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

// Camadas do ADR-0001 ("Teste de arquitetura"). Tabela em docs/architecture/pocketoo/fronteiras-de-import.md.
const camada = (type) => ({ element: { type } });
const mesmaFeature = {
  element: { type: 'feature', captured: { feature: '{{ from.element.captured.feature }}' } },
};
const SDK_FORA_DAS_CAMADAS_PURAS =
  '^(react-native|expo(-[^/]+)?|@react-native-firebase/[^/]+|firebase(-[^/]+)?|@anthropic-ai/[^/]+)(/|$)';

export default defineConfig(
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/.expo/',
    '**/coverage/',
    '.claude/',
    '.agents/',
    'docs/',
    'scripts/',
    'functions/lib/',
    'tests/architecture/fixtures/',
  ]),
  { files: ['**/*.{ts,tsx}'], extends: [tseslint.configs.recommended] },
  {
    files: ['apps/mobile/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
  },
  { files: ['**/*.config.js'], languageOptions: { sourceType: 'commonjs' } },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: 'apps/mobile' } },
      'boundaries/legacy-templates': false,
      'boundaries/elements': [
        { type: 'routes', pattern: 'apps/mobile/app' },
        { type: 'feature', pattern: 'apps/mobile/src/features/*', capture: ['feature'] },
        { type: 'shared', pattern: 'apps/mobile/src/shared' },
        { type: 'domain', pattern: 'packages/domain' },
        { type: 'functions', pattern: 'functions' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { from: camada('routes'), allow: { to: [camada('feature'), camada('shared')] } },
            {
              from: camada('feature'),
              allow: { to: [mesmaFeature, camada('shared'), camada('domain')] },
            },
            { from: camada('shared'), allow: { to: [camada('shared'), camada('domain')] } },
            { from: camada('functions'), allow: { to: camada('domain') } },
          ],
        },
      ],
    },
  },
  {
    files: [
      'packages/domain/**/*.{ts,tsx}',
      'apps/mobile/src/features/*/{application,model}/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: SDK_FORA_DAS_CAMADAS_PURAS,
              message: 'Domínio, application e model não importam framework nem SDK (ADR-0001).',
            },
          ],
        },
      ],
    },
  },
);
