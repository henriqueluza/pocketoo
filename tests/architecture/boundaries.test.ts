import { spawnSync } from 'node:child_process';
import { join, relative } from 'node:path';

// Roda o ESLint real, com o eslint.config.mjs da raiz, sobre uma árvore de exemplo que
// espelha os caminhos do monorepo (tests/architecture/fixtures). Prova que o lint falha.
const root = join(__dirname, '..', '..');
const fixtures = join(__dirname, 'fixtures');
const SDKS = [
  'react-native',
  'expo-secure-store',
  '@react-native-firebase/app',
  'firebase-admin',
  '@anthropic-ai/sdk',
];

type Finding = { ruleId: string; message: string };
let exitCode: number | null;
const findings = new Map<string, Finding[]>();

beforeAll(() => {
  const eslint = join(root, 'node_modules', 'eslint', 'bin', 'eslint.js');
  const args = [eslint, '--config', join(root, 'eslint.config.mjs'), '--format', 'json', '.'];
  const run = spawnSync(process.execPath, args, { cwd: fixtures, encoding: 'utf8' });
  exitCode = run.status;
  const results: { filePath: string; messages: Finding[] }[] = JSON.parse(run.stdout);
  for (const { filePath, messages } of results) {
    findings.set(relative(fixtures, filePath).split('\\').join('/'), messages);
  }
}, 60_000);

const of = (file: string) => {
  const found = findings.get(file);
  if (!found) throw new Error(`O ESLint não analisou ${file}`);
  return found;
};

it('o comando de lint termina com erro', () => {
  expect(exitCode).toBe(1);
});

describe('framework e SDK fora das camadas puras', () => {
  it.each([
    'packages/domain/src/sdk.ts',
    'apps/mobile/src/features/a/application/sdk.ts',
    'apps/mobile/src/features/a/model/sdk.ts',
  ])('%s: cada import de SDK é um erro', (file) => {
    const found = of(file);
    expect(found.map((f) => f.ruleId)).toEqual(SDKS.map(() => 'no-restricted-imports'));
    SDKS.forEach((sdk, i) => expect(found[i]?.message).toContain(`'${sdk}'`));
  });
});

describe('camadas do ADR-0001', () => {
  it.each([
    ['apps/mobile/app/importsDomain.ts', '"routes" to elements of type "domain"'],
    ['apps/mobile/src/features/a/ui/crossFeature.ts', 'to elements of type "feature"'],
    ['apps/mobile/src/features/a/ui/crossFeatureAlias.ts', 'to elements of type "feature"'],
    ['apps/mobile/src/shared/lib/importsFeature.ts', '"shared" to elements of type "feature"'],
    ['packages/domain/src/importsApp.ts', '"domain" to elements of type "shared"'],
    ['functions/src/importsApp.ts', '"functions" to elements of type "shared"'],
  ])('%s viola a fronteira', (file, text) => {
    const found = of(file);
    expect(found.map((f) => f.ruleId)).toEqual(['boundaries/dependencies']);
    expect(found[0]?.message).toContain(text);
  });

  it.each([
    'apps/mobile/app/route.ts',
    'apps/mobile/src/features/a/storage/allowed.ts',
    'functions/src/allowed.ts',
  ])('%s só tem imports permitidos', (file) => {
    expect(of(file)).toEqual([]);
  });
});
