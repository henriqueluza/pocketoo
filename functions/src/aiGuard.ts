import { getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import * as logger from 'firebase-functions/logger';
import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';

/** Opções que toda função chamável de IA deve usar em `onCall`. */
export const AI_CALLABLE_OPTIONS = { enforceAppCheck: true, maxInstances: 2, timeoutSeconds: 30 };
/** `details.reason` que o app lê como "siga sem IA" (teto mensal ou estado do limite ilegível). */
export const AI_UNAVAILABLE = 'ai-unavailable';
export const AI_DAILY_LIMIT = 'ai-daily-limit';
const SAO_PAULO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });
// Claude Haiku 5.5 em prompts de até 100 mil tokens: US$ 0,10 e US$ 0,50 por milhão de tokens.
const INPUT_NANO_USD = 100;
const OUTPUT_NANO_USD = 500;
const CACHE_WRITE_EXTRA = 0.25;

/** Consumo informado pelo provedor na resposta (campo `usage` da Messages API). */
export type AiUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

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
 * Único caminho até o provedor de IA: confere o teto do mês e o limite diário de `uid`, chama
 * `call` com o teto de tokens de saída e soma o consumo informado pelo provedor.
 */
export async function runAiCall<T extends { usage: AiUsage }>(
  uid: string,
  call: (maxOutputTokens: number) => Promise<T>,
): Promise<T> {
  const db = getFirestore(getApps()[0] ?? initializeApp());
  const day = SAO_PAULO_DAY.format(new Date());
  const month = day.slice(0, 7);
  const monthRef = db.doc(`aiUsage/${month}`);
  const dayRef = db.doc(`aiUsage/${month}/daily/${day}_${uid}`);
  const budget = setting('AI_MONTHLY_BUDGET_USD', 3) * 1e9;
  const dailyLimit = setting('AI_DAILY_CALLS_PER_USER', 30);

  let blocked: string | undefined;
  try {
    blocked = await db.runTransaction(async (tx) => {
      const spent = await tx.get(monthRef);
      const today = await tx.get(dayRef);
      // Só campo ausente vale 0: `null`, texto ou NaN no mês bloqueiam em vez de liberar.
      const stored: unknown = spent.get('costNanoUsd');
      const cost = stored === undefined ? 0 : stored;
      if (!(typeof cost === 'number' && cost < budget)) return AI_UNAVAILABLE;
      // Comparação negada: contador diário corrompido também bloqueia.
      if (!((today.get('calls') ?? 0) < dailyLimit)) return AI_DAILY_LIMIT;
      tx.set(dayRef, { uid, calls: FieldValue.increment(1) }, { merge: true });
      return undefined;
    });
  } catch {
    logger.error('ai_guard_state_unavailable');
    throw new HttpsError('unavailable', 'IA indisponível.', { reason: AI_UNAVAILABLE });
  }
  if (blocked === AI_UNAVAILABLE) {
    logger.warn('ai_budget_exhausted', { month });
    throw new HttpsError('failed-precondition', 'IA desligada até o próximo mês.', {
      reason: AI_UNAVAILABLE,
    });
  }
  if (blocked) {
    throw new HttpsError('resource-exhausted', 'Limite diário de IA atingido.', {
      reason: AI_DAILY_LIMIT,
    });
  }

  const result = await call(setting('AI_MAX_OUTPUT_TOKENS', 512));
  const usage = result.usage;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const inputTokens = usage.input_tokens + cacheWrite + (usage.cache_read_input_tokens ?? 0);
  const costNanoUsd = Math.ceil(
    (inputTokens + CACHE_WRITE_EXTRA * cacheWrite) * INPUT_NANO_USD +
      usage.output_tokens * OUTPUT_NANO_USD,
  );
  try {
    await monthRef.set(
      {
        costNanoUsd: FieldValue.increment(costNanoUsd),
        inputTokens: FieldValue.increment(inputTokens),
        outputTokens: FieldValue.increment(usage.output_tokens),
        calls: FieldValue.increment(1),
      },
      { merge: true },
    );
  } catch {
    // A resposta já foi paga: devolve o resultado e deixa o custo no log para reconciliação.
    logger.error('ai_usage_record_failed', { month, costNanoUsd });
  }
  return result;
}
