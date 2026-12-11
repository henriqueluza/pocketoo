import * as logger from 'firebase-functions/logger';
import { AI_CALLABLE_OPTIONS, requireAiCaller, runAiCall } from '../aiGuard';

type Doc = Record<string, unknown>;
type Ref = { path: string };
const mockDocs = new Map<string, Doc>();
const mockFail = { read: false, write: false };
const mockWrite = (path: string, data: Record<string, { inc?: number }>) => {
  const doc = { ...mockDocs.get(path) };
  for (const [key, value] of Object.entries(data)) {
    doc[key] = value?.inc === undefined ? value : Number(doc[key] ?? 0) + value.inc;
  }
  mockDocs.set(path, doc);
};
const mockTx = {
  get: async (ref: Ref) => ({ get: (field: string) => mockDocs.get(ref.path)?.[field] }),
  set: (ref: Ref, data: Doc) => mockWrite(ref.path, data as never),
};
jest.mock('firebase-admin/app', () => ({ getApps: () => [{}], initializeApp: jest.fn() }));
jest.mock('firebase-admin/firestore', () => ({
  FieldValue: { increment: (inc: number) => ({ inc }) },
  getFirestore: () => ({
    doc: (path: string) => ({
      path,
      set: async (data: Doc) => {
        if (mockFail.write) throw new Error('offline');
        mockWrite(path, data as never);
      },
    }),
    runTransaction: async (run: (tx: typeof mockTx) => unknown) => {
      if (mockFail.read) throw new Error('offline');
      return run(mockTx);
    },
  }),
}));
jest.mock('firebase-functions/logger', () => ({ warn: jest.fn(), error: jest.fn() }));
jest.mock('firebase-functions/v2/https', () => ({
  HttpsError: jest.fn((code: string, message: string, details?: unknown) =>
    Object.assign(new Error(message), { code, details }),
  ),
}));

const provider = jest.fn(async (maxOutputTokens: number) => ({
  content: 'gasto secreto',
  maxOutputTokens,
  usage: { input_tokens: 1000, output_tokens: 200, cache_creation_input_tokens: 100 },
}));
const todayPath = (uid: string) => `aiUsage/2026-12/daily/2026-12-10_${uid}`;

beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-10T15:00:00Z') });
  mockDocs.clear();
  Object.assign(mockFail, { read: false, write: false });
  jest.clearAllMocks();
  process.env.AI_DAILY_CALLS_PER_USER = '2';
  delete process.env.AI_MONTHLY_BUDGET_USD;
});

it('recusa chamada sem Auth ou sem App Check', () => {
  const auth = { uid: 'u1' } as never;
  const refused = expect.objectContaining({ code: 'unauthenticated' });
  expect(() => requireAiCaller({ app: {} as never })).toThrow(refused);
  expect(() => requireAiCaller({ auth })).toThrow(refused);
  expect(requireAiCaller({ auth, app: {} as never })).toBe('u1');
});

it('define App Check, maxInstances baixo e teto de tokens por chamada', async () => {
  expect(AI_CALLABLE_OPTIONS).toMatchObject({ enforceAppCheck: true, maxInstances: 2 });
  expect((await runAiCall('u1', provider)).maxOutputTokens).toBe(512);
});

it('passou do limite diário: resource-exhausted sem chamar o provedor, só para aquela usuária', async () => {
  await runAiCall('u1', provider);
  await runAiCall('u1', provider);
  await expect(runAiCall('u1', provider)).rejects.toMatchObject({ code: 'resource-exhausted' });
  expect(provider).toHaveBeenCalledTimes(2);
  expect(mockDocs.get(todayPath('u1'))).toEqual({ uid: 'u1', calls: 2 });
  await expect(runAiCall('u2', provider)).resolves.toBeDefined();
  jest.setSystemTime(new Date('2026-12-11T03:00:00Z')); // meia-noite em São Paulo
  await expect(runAiCall('u1', provider)).resolves.toBeDefined();
});

it('falha fechado, sem uid no log, se o contador não puder ser lido ou estiver corrompido', async () => {
  mockFail.read = true;
  const off = { code: 'unavailable', details: { reason: 'ai-unavailable' } };
  await expect(runAiCall('uid-da-ana', provider)).rejects.toMatchObject(off);
  expect(JSON.stringify(jest.mocked(logger.error).mock.calls)).toBe(
    '[["ai_guard_state_unavailable"]]',
  );
  mockFail.read = false;
  mockDocs.set(todayPath('u1'), { calls: 'x' });
  await expect(runAiCall('u1', provider)).rejects.toMatchObject({ code: 'resource-exhausted' });
  expect(provider).not.toHaveBeenCalled();
});

it('conta o consumo pelos tokens da resposta do provedor', async () => {
  await runAiCall('u1', provider);
  expect(mockDocs.get('aiUsage/2026-12')).toEqual({
    costNanoUsd: 1000 * 100 + 100 * 125 + 200 * 500,
    inputTokens: 1100,
    outputTokens: 200,
    calls: 1,
  });
});

it('passou do teto mensal: IA desligada com código "siga sem IA" até o mês virar', async () => {
  mockDocs.set('aiUsage/2026-12', { costNanoUsd: 3e9 });
  const off = { code: 'failed-precondition', details: { reason: 'ai-unavailable' } };
  await expect(runAiCall('u1', provider)).rejects.toMatchObject(off);
  mockDocs.set('aiUsage/2026-12', { costNanoUsd: 'x' });
  await expect(runAiCall('u1', provider)).rejects.toMatchObject(off);
  expect(provider).not.toHaveBeenCalled();
  jest.setSystemTime(new Date('2027-01-01T03:00:00Z')); // meia-noite em São Paulo
  await expect(runAiCall('u1', provider)).resolves.toBeDefined();
});

it('AI_MONTHLY_BUDGET_USD: 0 desliga a IA e um valor próprio vale no lugar do padrão', async () => {
  process.env.AI_MONTHLY_BUDGET_USD = '0';
  await expect(runAiCall('u1', provider)).rejects.toMatchObject({ code: 'failed-precondition' });
  expect(provider).not.toHaveBeenCalled();
  process.env.AI_MONTHLY_BUDGET_USD = '5';
  mockDocs.set('aiUsage/2026-12', { costNanoUsd: 4e9 });
  await expect(runAiCall('u1', provider)).resolves.toBeDefined();
  mockDocs.set('aiUsage/2026-12', { costNanoUsd: 5e9 });
  await expect(runAiCall('u1', provider)).rejects.toMatchObject({ code: 'failed-precondition' });
});

it('conta a leitura de cache como entrada cheia', async () => {
  const usage = { input_tokens: 10, output_tokens: 20, cache_read_input_tokens: 300 };
  await runAiCall('u1', async () => ({ usage }));
  expect(mockDocs.get('aiUsage/2026-12')).toMatchObject({
    costNanoUsd: 310 * 100 + 20 * 500,
    inputTokens: 310,
  });
});

it('custo do mês nulo é ilegível e bloqueia sem chamar o provedor', async () => {
  mockDocs.set('aiUsage/2026-12', { costNanoUsd: null });
  await expect(runAiCall('u1', provider)).rejects.toMatchObject({ code: 'failed-precondition' });
  expect(provider).not.toHaveBeenCalled();
});

it('nunca põe conteúdo nem uid da usuária no log', async () => {
  mockFail.write = true;
  await expect(runAiCall('uid-da-ana', provider)).resolves.toBeDefined();
  mockDocs.set('aiUsage/2026-12', { costNanoUsd: 3e9 });
  await expect(runAiCall('uid-da-ana', provider)).rejects.toBeDefined();
  const logged = JSON.stringify([
    jest.mocked(logger.error).mock.calls,
    jest.mocked(logger.warn).mock.calls,
  ]);
  expect(logged).toContain('ai_usage_record_failed');
  expect(logged).toContain('ai_budget_exhausted');
  expect(logged).not.toMatch(/gasto secreto|uid-da-ana/);
});
