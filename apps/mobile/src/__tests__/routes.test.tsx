// A lista de telas vem de `docs/design/telas/README.md`: cada linha precisa de uma rota em `app/`.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

const appDir = path.resolve(__dirname, '../../app');
const readme = path.resolve(__dirname, '../../../../docs/design/telas/README.md');

const screens = [...readFileSync(readme, 'utf8').matchAll(/^\| \d{2} \| ([^|]+?) \|/gm)].map(
  (row) => row[1],
);
const routes = readdirSync(appDir, { recursive: true, encoding: 'utf8' }).filter(
  (file) => file.endsWith('.tsx') && !file.endsWith('_layout.tsx'),
);

const shown: string[] = [];

it.each(routes)('a rota %s mostra só o nome de uma tela', async (file) => {
  const { default: Route }: { default: ComponentType } = require(path.join(appDir, file));
  await render(<Route />);
  const name = screen.getByRole('heading').props.children;
  expect(screen.toJSON()).toMatchObject({ children: [{ children: [name] }] });
  shown.push(name);
});

it('há exatamente uma rota para cada tela do README', () => {
  expect(screens).toHaveLength(53);
  expect([...shown].sort()).toEqual([...screens].sort());
});
