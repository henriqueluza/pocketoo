// Planos da Fase 2 (sem cobrança). O documento `entitlements/{uid}` é escrito só pelo backend.
export const PLANOS = ['free', 'founder'] as const;
export type Plano = (typeof PLANOS)[number];
export const PLANO_PADRAO: Plano = 'free';

// Valores embutidos do Remote Config: valem sem internet e antes do primeiro fetch.
export const FLAGS_PADRAO = { planos_ativos: false } as const;
export type Flags = { [Chave in keyof typeof FLAGS_PADRAO]: boolean };
export type ChaveFlag = keyof Flags;

// Sem documento, campo ausente ou valor desconhecido: menor privilégio (`free`).
export function planoDe(dados: unknown): Plano {
  const plano = (dados as { plan?: unknown } | null | undefined)?.plan;
  return PLANOS.find((conhecido) => conhecido === plano) ?? PLANO_PADRAO;
}

export function flagsDe(ler: (chave: ChaveFlag) => boolean): Flags {
  const chaves = Object.keys(FLAGS_PADRAO) as ChaveFlag[];
  return Object.fromEntries(chaves.map((chave) => [chave, ler(chave)])) as Flags;
}
