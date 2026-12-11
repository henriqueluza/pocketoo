import { describe, expect, it, jest } from '@jest/globals';

// O tsconfig do domínio não carrega os tipos do Node (`types: []`), para que o código de
// produção não use API de plataforma sem o compilador reclamar. Este teste precisa ler os
// arquivos do pacote, então declara só o que usa em vez de abrir os tipos do Node para todos.
declare const __dirname: string;
const fs = jest.requireActual<{
  readdirSync(dir: string, options: { recursive: true; encoding: 'utf8' }): string[];
  readFileSync(file: string, encoding: 'utf8'): string;
}>('node:fs');
const path = jest.requireActual<{
  dirname(file: string): string;
  join(...parts: string[]): string;
  resolve(...parts: string[]): string;
  sep: string;
}>('node:path');

const SRC_DIR = path.resolve(__dirname, '..');

const LITERAL_SPECIFIERS = [
  /\bfrom\s*['"`]([^'"`]+)['"`]/g,
  /\bimport\s*['"`]([^'"`]+)['"`]/g,
  /\b(?:import|require)\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/g,
];
const ANY_DYNAMIC_LOAD = /\b(?:import|require)\s*\(/g;
const LITERAL_DYNAMIC_LOAD = /\b(?:import|require)\s*\(\s*['"`][^'"`]+['"`]\s*\)/g;

/** Imports de `source` que saem do pacote: módulo externo, caminho para fora de `src` ou alvo calculado. */
function forbiddenImports(source: string, file: string): string[] {
  const specifiers = LITERAL_SPECIFIERS.flatMap((pattern) =>
    [...source.matchAll(pattern)].map((match) => match[1] ?? ''),
  );
  const forbidden = specifiers.filter((specifier) => {
    if (!specifier.startsWith('.')) return true;
    const target = path.resolve(path.dirname(file), specifier);
    return target !== SRC_DIR && !target.startsWith(SRC_DIR + path.sep);
  });
  const computed =
    (source.match(ANY_DYNAMIC_LOAD) ?? []).length -
    (source.match(LITERAL_DYNAMIC_LOAD) ?? []).length;
  return computed > 0 ? [...forbidden, '<import ou require com alvo calculado>'] : forbidden;
}

function productionFiles(): string[] {
  return fs
    .readdirSync(SRC_DIR, { recursive: true, encoding: 'utf8' })
    .filter((file) => /\.tsx?$/.test(file) && !file.split(path.sep).includes('__tests__'))
    .map((file) => path.join(SRC_DIR, file));
}

describe('fronteira do domínio', () => {
  const file = path.join(SRC_DIR, 'money.ts');

  it.each([
    ["import 'firebase/app';", 'firebase/app'],
    ["import { initializeApp } from 'firebase/app';", 'firebase/app'],
    [
      "import type { Timestamp } from '@react-native-firebase/firestore';",
      '@react-native-firebase/firestore',
    ],
    ["export * from 'expo-crypto';", 'expo-crypto'],
    ["const sdk = require('@anthropic-ai/sdk');", '@anthropic-ai/sdk'],
    ["const rn = await import('react-native');", 'react-native'],
    ["import { readFileSync } from 'node:fs';", 'node:fs'],
    ["import { x } from '../../../apps/mobile/src/x';", '../../../apps/mobile/src/x'],
    ['const mod = require(name);', '<import ou require com alvo calculado>'],
  ])('acusa %p', (source, specifier) => {
    expect(forbiddenImports(source, file)).toEqual([specifier]);
  });

  it.each([
    "import { Money } from './money';",
    "export * from './money';",
    "import type { Money } from '../money';",
    'const total = a.add(b);',
  ])('aceita %p', (source) => {
    expect(forbiddenImports(source, path.join(SRC_DIR, 'testing', 'in-memory.ts'))).toEqual([]);
  });

  it('nenhum arquivo de produção do domínio importa algo de fora do pacote', () => {
    const files = productionFiles();
    const violations = files.flatMap((productionFile) =>
      forbiddenImports(fs.readFileSync(productionFile, 'utf8'), productionFile).map(
        (specifier) => `${productionFile.slice(SRC_DIR.length + 1)} -> ${specifier}`,
      ),
    );

    expect(files.length).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});
