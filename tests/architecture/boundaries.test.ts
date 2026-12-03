import { spawnSync } from 'node:child_process';
import { join, relative } from 'node:path';

// Roda o ESLint real, com o eslint.config.mjs da raiz, sobre tests/architecture/fixtures,
// uma árvore de exemplo que espelha os caminhos do monorepo.
const root = join(__dirname, '..', '..');
const fixtures = join(__dirname, 'fixtures');
const SDK = 'no-restricted-imports';
const LAYER = 'boundaries/dependencies';
const firebase = ['@react-native-firebase/app', 'firebase-admin'];
const sdks = ['react-native', 'expo-secure-store', ...firebase, '@anthropic-ai/sdk'];

type Finding = { ruleId: string; message: string };
let exitCode: number | null;
const findings = new Map<string, Finding[]>();

beforeAll(() => {
  const eslint = join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
  const args = [eslint, '--config', join(root, 'eslint.config.mjs'), '--format', 'json', '.'];
  const run = spawnSync(process.execPath, args, { cwd: fixtures, encoding: 'utf8' });
  exitCode = run.status;
  const results: { filePath: string; messages: Finding[] }[] = JSON.parse(run.stdout);
  for (const { filePath, messages } of results)
    findings.set(relative(fixtures, filePath), messages);
}, 60_000);

it('o lint termina com erro', () => expect(exitCode).toBe(1));

// Arquivo, regra esperada e um trecho da mensagem de cada erro, na ordem das linhas.
it.each<[string, string, string[]]>([
  ['packages/domain/src/sdk.ts', SDK, sdks],
  ['apps/mobile/src/features/a/application/sdk.ts', SDK, sdks],
  ['apps/mobile/src/features/a/model/sdk.ts', SDK, sdks],
  ['apps/mobile/app/importsDomain.ts', LAYER, ['"routes" to elements of type "domain"']],
  ['apps/mobile/src/features/a/ui/crossFeature.ts', LAYER, ['to elements of type "feature"']],
  ['apps/mobile/src/features/a/ui/crossFeatureAlias.ts', LAYER, ['to elements of type "feature"']],
  [
    'apps/mobile/src/shared/lib/importsFeature.ts',
    LAYER,
    ['"shared" to elements of type "feature"'],
  ],
  ['packages/domain/src/importsApp.ts', LAYER, ['"domain" to elements of type "shared"']],
  ['functions/src/importsApp.ts', LAYER, ['"functions" to elements of type "shared"']],
  ['apps/mobile/app/route.ts', '', []],
  ['apps/mobile/src/features/a/storage/allowed.ts', '', []],
  ['functions/src/allowed.ts', '', []],
])('%s', (file, rule, fragments) => {
  const found = findings.get(file);
  expect(found?.map((f) => f.ruleId)).toEqual(fragments.map(() => rule));
  fragments.forEach((text, i) => expect(found?.[i]?.message).toContain(text));
});
