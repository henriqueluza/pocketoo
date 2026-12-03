import { FLAGS_PADRAO, flagsDe, planoDe } from '../model/plano';

it.each([
  [undefined, 'free'],
  [{}, 'free'],
  [{ plan: 'lifetime' }, 'free'],
  [{ plan: 'founder' }, 'founder'],
])('documento %j vale o plano %s', (dados, esperado) => {
  expect(planoDe(dados)).toBe(esperado);
});

it('lê cada flag conhecida da fonte de valores', () => {
  expect(flagsDe(() => true)).toEqual({ planos_ativos: true });
  expect(FLAGS_PADRAO).toEqual({ planos_ativos: false });
});
