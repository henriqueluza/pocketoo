/** Tempo em segundo plano a partir do qual o app pede a digital de novo. */
export const LOCK_AFTER_MS = 60_000;

/** Ao voltar para o app: bloqueia se ele ficou 1 minuto ou mais em segundo plano. */
export function shouldLockOnReturn(backgroundSince: number | null, now: number): boolean {
  return backgroundSince !== null && now - backgroundSince >= LOCK_AFTER_MS;
}
