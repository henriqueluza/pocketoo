import { planoDe } from '../model/plano';

it.each([
  [undefined, 'free'],
  [{}, 'free'],
  [{ plan: 'lifetime' }, 'free'],
  [{ plan: 'founder' }, 'founder'],
])('documento %j vale o plano %s', (dados, esperado) => {
  expect(planoDe(dados)).toBe(esperado);
});
