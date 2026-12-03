// Monta `lib/`, o diretório de Functions enviado ao Firebase (ver `firebase.json`).
// O código vira um único arquivo com o `@pocketoo/domain` embutido, porque o pacote do
// workspace não existe no registro do npm e o Cloud Build não conseguiria instalá-lo.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = join(root, 'lib');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

await build({
  entryPoints: [join(root, 'src/index.ts')],
  outfile: join(outDir, 'index.js'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node24',
  // Dependências de produção são instaladas na nuvem; o resto entra no bundle.
  external: Object.keys(pkg.dependencies),
  logLevel: 'warning',
});

const deployPkg = {
  name: 'pocketoo-functions-deploy',
  private: true,
  main: 'index.js',
  engines: pkg.engines,
  dependencies: pkg.dependencies,
};
writeFileSync(join(outDir, 'package.json'), `${JSON.stringify(deployPkg, null, 2)}\n`);
