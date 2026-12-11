// A lista de telas vem de `docs/design/telas/README.md`: cada linha precisa de uma rota em `app/`.
// Tela construída troca o próprio arquivo de rota e este teste não muda; só muda se o caminho mudar.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { render, screen } from '@testing-library/react-native';
import type { ComponentType } from 'react';

const appDir = path.resolve(__dirname, '../../app');
const readme = path.resolve(__dirname, '../../../../docs/design/telas/README.md');
const names = [...readFileSync(readme, 'utf8').matchAll(/^\| \d{2} \| ([^|]+?) \|/gm)].map(
  (row) => row[1],
);

// A rota de cada tela, na ordem da numeração do README (01 a 53).
const ROUTES = `
  (tabs)/index home/business transactions/new cards/statement (tabs)/summaries onboarding/index
  transactions/by-category recurring/subscriptions auth/welcome auth/sign-up auth/unlock
  onboarding/habits onboarding/goals onboarding/company onboarding/plan onboarding/tutorial
  settings/help transactions/new-installments transactions/new-company-paid-personally
  transactions/listening transactions/missing-amount transactions/new-income transactions/index
  (tabs)/cards cards/new debts/index debts/detail recurring/index recurring/new limits/index
  limits/edit limits/near-alert limits/event-over-budget summaries/month summaries/strategies
  workspaces/settlement workspaces/events/index workspaces/events/detail workspaces/categories/index
  workspaces/categories/new import/index import/columns import/review notifications/index
  notifications/settings (tabs)/more settings/data settings/delete-account home/first-day
  states/loading states/offline states/error workspaces/categories/mascots
`
  .trim()
  .split(/\s+/);

const file = (route: string) => path.join(appDir, `${route}.tsx`);
const screens = ROUTES.map((route, i) => [route, names[i]] as const);
const stillEmpty = screens.filter(
  ([route]) =>
    existsSync(file(route)) && readFileSync(file(route), 'utf8').includes('emptyScreen('),
);

it('há uma rota própria para cada uma das telas do README', () => {
  expect(names).toHaveLength(53);
  expect(new Set(ROUTES).size).toBe(names.length);
  expect(ROUTES.filter((route) => !existsSync(file(route)))).toEqual([]);
});

it.each(stillEmpty)('a rota vazia %s mostra só o nome da tela: %s', async (route, name) => {
  const { default: Route } = jest.requireActual<{ default: ComponentType }>(file(route));
  await render(<Route />);
  expect(screen.toJSON()).toMatchObject({ children: [{ children: [name] }] });
});
