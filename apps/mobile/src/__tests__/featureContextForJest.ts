// O Jest não tem `require.context`: monta o equivalente com o ponyfill do Expo Router,
// lendo os argumentos do `featureContext.ts` real para o teste cobrir a convenção usada no app.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import requireContext from 'expo-router/build/testing-library/require-context-ponyfill';

const appRoot = path.resolve(__dirname, '../..');
const source = readFileSync(path.join(appRoot, 'featureContext.ts'), 'utf8');
const [, directory, pattern] =
  source.match(/require\.context\(\s*'([^']+)',\s*true,\s*\/(.+)\/,?\s*\)/) ?? [];
if (!directory || !pattern) throw new Error('featureContext.ts fora do formato esperado');

export const featureContext = requireContext(
  path.join(appRoot, directory),
  true,
  new RegExp(pattern),
);
