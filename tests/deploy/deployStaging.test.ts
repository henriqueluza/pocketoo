import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const json = (path: string) => JSON.parse(read(path));
// O arquivo ativo vale assim que existir; até um humano movê-lo, os testes cobrem a proposta.
const active = '.github/workflows/deploy-staging.yml';
const workflow = read(
  existsSync(join(root, active)) ? active : 'docs/infra/deploy-staging.workflow.yml',
);

describe('workflow deploy-staging', () => {
  it('roda só em push para main', () => {
    const triggers = workflow.match(/^on:\n((?: .*\n)+)/m)?.[1];
    expect(triggers).toBe('  push:\n    branches: [main]\n');
  });

  it('publica com projeto e alvos explícitos', () => {
    expect(workflow.match(/firebase deploy/g)).toHaveLength(1);
    expect(workflow).toMatch(
      /firebase deploy\s+--project pocketoo-staging\s+--only firestore:rules,firestore:indexes,functions,hosting\s/,
    );
    expect(workflow).not.toContain('pocketoo-prod');
  });

  it('autentica por OIDC, sem chave de service account', () => {
    expect(workflow).toContain('workload_identity_provider:');
    expect(workflow).not.toMatch(/credentials_json|FIREBASE_TOKEN|private_key/);
    const secrets = [...workflow.matchAll(/secrets\.(\w+)/g)].map((match) => match[1]);
    expect(new Set(secrets)).toEqual(new Set(['EXPO_TOKEN']));
  });

  it('fixa toda action por SHA, com a versão em comentário', () => {
    const uses = workflow.match(/uses: .*/g) ?? [];
    expect(uses.length).toBeGreaterThan(0);
    for (const line of uses) expect(line).toMatch(/^uses: [\w./-]+@[0-9a-f]{40} # v?\d+\.\d+/);
  });

  it('só concede escrita de id-token, e só ao job do Firebase', () => {
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n/m);
    expect(workflow.match(/^ +[\w-]+: write(-all)?$/gm)).toEqual(['      id-token: write']);
    expect(workflow.slice(0, workflow.indexOf('  eas-preview:'))).toContain('id-token: write');
  });

  it('pede o build preview com a versão do eas-cli fixada', () => {
    expect(workflow).toMatch(/eas-cli@\d+\.\d+\.\d+ build\s+--profile preview\s/);
    expect(workflow).not.toMatch(/--profile production|eas(-cli@\S+)? submit/);
  });
});

describe('eas.json', () => {
  const { build } = json('apps/mobile/eas.json');

  it.each(['development', 'preview'])('aponta o perfil %s para o Firebase de staging', (name) => {
    expect(build[name].env).toEqual({ APP_ENV: 'staging' });
    expect(build[name].environment).toBe(name);
    expect(build[name].distribution).toBe('internal');
  });

  it('gera dev client no perfil development e canal preview no perfil preview', () => {
    expect(build.development.developmentClient).toBe(true);
    expect(build.preview.channel).toBe('preview');
  });
});

describe('README, "Deploy em staging"', () => {
  const section = read('README.md').split('\n## Deploy em staging\n')[1]?.split('\n## ')[0];

  it.each([
    'workload-identity-pools create',
    'environment `staging`',
    'GCP_WORKLOAD_IDENTITY_PROVIDER',
    'GCP_DEPLOY_SERVICE_ACCOUNT',
    'EAS_PROJECT_ID',
    'EXPO_TOKEN',
    'GOOGLE_SERVICES_JSON',
  ])('explica a configuração única: %s', (term) => {
    expect(section).toContain(term);
  });
});

describe('pacote enviado ao Firebase', () => {
  const firebase = json('firebase.json');

  beforeAll(() => {
    execFileSync(process.execPath, [join(root, 'functions/build.mjs')]);
  });

  it('tem Rules, índices e arquivos do Hosting versionados', () => {
    for (const path of [firebase.firestore.rules, firebase.firestore.indexes]) {
      expect(existsSync(join(root, path))).toBe(true);
    }
    expect(existsSync(join(root, firebase.hosting.public, 'robots.txt'))).toBe(true);
  });

  it('monta as Functions com as dependências de produção e sem pacotes do workspace', () => {
    const [functions] = firebase.functions;
    const pkg = json(`${functions.source}/package.json`);
    expect(pkg.dependencies).toEqual(json('functions/package.json').dependencies);
    expect(pkg.devDependencies).toBeUndefined();
    expect(read(`${functions.source}/${pkg.main}`)).not.toMatch(/require\(["']@pocketoo\//);
  });

  it('gera um bundle que o Node carrega e que configura a região', () => {
    const script = `process.stdout.write(require('./functions/lib').REGION)`;
    const output = execFileSync(process.execPath, ['-e', script], { cwd: root });
    expect(output.toString()).toBe('southamerica-east1');
  });
});
