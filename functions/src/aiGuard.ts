import { getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import * as logger from 'firebase-functions/logger';
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';

/** Opções que toda função chamável de IA deve usar em `onCall`. */
export const AI_CALLABLE_OPTIONS = { enforceAppCheck: true, maxInstances: 2, timeoutSeconds: 30 };
/** `details.reason` que o app lê como "siga sem IA" (estado do limite ilegível). */
export const AI_UNAVAILABLE = 'ai-unavailable';
export const AI_DAILY_LIMIT = 'ai-daily-limit';
const SAO_PAULO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

/** Consumo informado pelo provedor na resposta (campo `usage` da Messages API). */
export type AiUsage = { input_tokens: number; output_tokens: number };

/** Lê um limite numérico do ambiente; valor ausente ou inválido cai no padrão da Fase 1. */
function setting(name: string, fallback: number): number {
  const raw = process.env[name];
  const value = Number(raw);
  return raw && Number.isFinite(value) && value >= 0 ? value : fallback;
}

/** Recusa a chamada sem Auth ou sem App Check e devolve o uid de quem chamou. */
export function requireAiCaller(request: Pick<CallableRequest, 'auth' | 'app'>): string {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Autenticação obrigatória.');
  if (!request.app) throw new HttpsError('unauthenticated', 'App Check obrigatório.');
  return request.auth.uid;
}

/**
 * Único caminho até o provedor de IA: confere o limite diário de `uid` e só então chama `call`,
 * passando o teto de tokens de saída.
 */
export async function runAiCall<T extends { usage: AiUsage }>(
  uid: string,
  call: (maxOutputTokens: number) => Promise<T>,
): Promise<T> {
  const db = getFirestore(getApps()[0] ?? initializeApp());
  const day = SAO_PAULO_DAY.format(new Date());
  const dayRef = db.doc(`aiUsage/${day.slice(0, 7)}/daily/${day}_${uid}`);
  const dailyLimit = setting('AI_DAILY_CALLS_PER_USER', 30);

  let allowed: boolean;
  try {
    allowed = await db.runTransaction(async (tx) => {
      const today = await tx.get(dayRef);
      // Comparação negada: valor corrompido (NaN) bloqueia em vez de liberar.
      if (!((today.get('calls') ?? 0) < dailyLimit)) return false;
      tx.set(dayRef, { uid, calls: FieldValue.increment(1) }, { merge: true });
      return true;
    });
  } catch {
    logger.error('ai_guard_state_unavailable');
    throw new HttpsError('unavailable', 'IA indisponível.', { reason: AI_UNAVAILABLE });
  }
  if (!allowed) {
    throw new HttpsError('resource-exhausted', 'Limite diário de IA atingido.', {
      reason: AI_DAILY_LIMIT,
    });
  }
  return call(setting('AI_MAX_OUTPUT_TOKENS', 512));
}
