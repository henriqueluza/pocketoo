// Planos da Fase 2 (sem cobrança). O documento `entitlements/{uid}` é escrito só pelo backend.
export const PLANOS = ['free', 'founder'] as const;
export type Plano = (typeof PLANOS)[number];
export const PLANO_PADRAO: Plano = 'free';

export const FLAGS_PADRAO = { planos_ativos: false }; // Remote Config embutido: vale offline.
export type Flags = typeof FLAGS_PADRAO;

// Sem documento, campo ausente ou valor desconhecido: menor privilégio (`free`).
export function planoDe(dados: unknown): Plano {
  const plano = (dados as { plan?: unknown } | null | undefined)?.plan;
  return PLANOS.find((conhecido) => conhecido === plano) ?? PLANO_PADRAO;
}
