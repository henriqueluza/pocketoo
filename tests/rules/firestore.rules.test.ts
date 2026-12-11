import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import type { RulesTestContext, RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, collectionGroup, deleteDoc, doc, getDoc, getDocs } from 'firebase/firestore';
import { query, setDoc, updateDoc, where } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

type Data = Record<string, unknown>;
type Firestore = ReturnType<RulesTestContext['firestore']>;
let env: RulesTestEnvironment;
const rules = readFileSync(resolve(__dirname, '../../firestore.rules'), 'utf8');

// ana: dona de pA (pessoal) e bA (empresa). bia: dona de pB. caio: membro só de bA.
const workspace = (type: string, members: Data): Data => ({
  type,
  name: 'Espaço',
  baseCurrency: 'BRL',
  members,
});
const tx: Data = { kind: 'expense', amountMinor: 1990, currency: 'BRL' };
const link: Data = {
  workspaceId: 'bA',
  fundingWorkspaceId: 'pA',
  kind: 'reimbursable',
  amountMinor: 5000,
  currency: 'BRL',
};
const writable = [
  'accounts',
  'categories',
  'projects',
  'invoices',
  'recurring',
  'debts',
  'budgets',
];
const backendOnly = [
  'entitlements/ana',
  'insights/ana/items/i1',
  'workspaces/pA/monthlyAggregates/2026-12',
];
const seed: Record<string, Data> = {
  'users/ana': { locale: 'pt-BR' },
  'workspaces/pA': workspace('personal', { ana: 'owner' }),
  'workspaces/bA': workspace('business', { ana: 'owner', caio: 'member' }),
  'workspaces/pB': workspace('personal', { bia: 'owner' }),
  'workspaces/pA/transactions/t1': tx,
  'links/l1': link,
  'links/invertido': { ...link, workspaceId: 'pA', fundingWorkspaceId: 'bA' },
  ...Object.fromEntries(writable.map((name) => [`workspaces/pA/${name}/d1`, { name: 'x' }])),
  ...Object.fromEntries(backendOnly.map((path) => [path, { plan: 'founder' }])),
};

beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-pocketoo', firestore: { rules } });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await Promise.all(Object.entries(seed).map(([path, data]) => setDoc(doc(db, path), data)));
  });
});
afterAll(() => env.cleanup());

const as = (uid: string | null): Firestore =>
  (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const parent = (path: string) => path.slice(0, path.lastIndexOf('/'));
const operations: Record<string, (db: Firestore, path: string) => Promise<unknown>> = {
  lê: (db, path) => getDoc(doc(db, path)),
  lista: (db, path) => getDocs(collection(db, parent(path))),
  'lista por grupo': (db, path) => getDocs(collectionGroup(db, path.split('/').at(-2)!)),
  // Grava o próprio conteúdo válido: a negação vem da autorização, não do formato.
  cria: (db, path) => setDoc(doc(db, `${parent(path)}/novo`), seed[path]!),
  atualiza: (db, path) => updateDoc(doc(db, path), { name: 'Outro' }),
  apaga: (db, path) => deleteDoc(doc(db, path)),
};

describe('isolamento entre usuários e entre espaços', () => {
  // pB é da própria bia: fica fora dos caminhos alheios (anônimo é coberto pelos demais espaços).
  const foreign = Object.keys(seed).filter((path) => path !== 'workspaces/pB');
  const cases = [null, 'bia'].flatMap((uid) =>
    foreign.flatMap((path) => Object.keys(operations).map((op) => [uid, op, path])),
  );
  it.each(cases)('nega: %s %s %s', async (uid, op, path) => {
    await assertFails(operations[op!]!(as(uid), path!));
  });

  it('membro só da empresa não alcança o espaço pessoal da dona', async () => {
    await assertFails(getDoc(doc(as('caio'), 'workspaces/pA')));
    await assertFails(getDoc(doc(as('caio'), 'workspaces/pA/transactions/t1')));
    await assertFails(setDoc(doc(as('caio'), 'workspaces/pA/transactions/t2'), tx));
    await assertSucceeds(setDoc(doc(as('caio'), 'workspaces/bA/transactions/t2'), tx));
  });

  it('nega subcoleção fora do modelo mesmo para a dona', async () => {
    await assertFails(setDoc(doc(as('ana'), 'workspaces/pA/segredos/s1'), { a: 1 }));
    await assertFails(getDoc(doc(as('ana'), 'workspaces/pA/segredos/s1')));
  });
});

it('nega por padrão um caminho sem regra, com ou sem login', async () => {
  for (const db of [as('ana'), as(null)]) {
    await assertFails(getDoc(doc(db, 'foraDoModelo/x1')));
    await assertFails(setDoc(doc(db, 'foraDoModelo/x1'), { a: 1 }));
  }
});

describe('dona do espaço', () => {
  it('lê o perfil e o espaço, e lista só os espaços em que é membro', async () => {
    const db = as('ana');
    await assertSucceeds(getDoc(doc(db, 'users/ana')));
    await assertSucceeds(setDoc(doc(db, 'users/ana'), { locale: 'en' }));
    await assertFails(deleteDoc(doc(db, 'users/ana')));
    await assertSucceeds(getDoc(doc(db, 'workspaces/pA')));
    const mine = query(
      collection(db, 'workspaces'),
      where('members.ana', 'in', ['owner', 'member']),
    );
    expect((await assertSucceeds(getDocs(mine))).size).toBe(2);
    await assertFails(getDocs(collection(db, 'workspaces')));
  });

  it.each([...writable, 'transactions'])(
    'lê, lista, cria, atualiza e apaga em %s',
    async (name) => {
      const db = as('ana');
      const path = `workspaces/pA/${name}/novo`;
      const data = name === 'transactions' ? tx : { name: 'x' };
      await assertSucceeds(setDoc(doc(db, path), data));
      await assertSucceeds(getDoc(doc(db, path)));
      await assertSucceeds(getDocs(collection(db, parent(path))));
      await assertSucceeds(updateDoc(doc(db, path), { note: 'ok' }));
      await assertSucceeds(deleteDoc(doc(db, path)));
    },
  );

  it('cria espaço só consigo como única dona', async () => {
    const db = as('ana');
    await assertSucceeds(setDoc(doc(db, 'workspaces/n1'), workspace('business', { ana: 'owner' })));
    for (const members of [
      { bia: 'owner' },
      { ana: 'member' },
      { ana: 'owner', bia: 'member' },
      {},
    ]) {
      await assertFails(setDoc(doc(db, 'workspaces/n2'), workspace('personal', members)));
    }
    await assertFails(setDoc(doc(db, 'workspaces/n2'), workspace('shared', { ana: 'owner' })));
    await assertFails(
      setDoc(doc(db, 'workspaces/n2'), { ...workspace('personal', { ana: 'owner' }), name: '' }),
    );
  });

  it('renomeia o espaço, mas não muda membros, tipo, moeda base nem apaga', async () => {
    const ref = doc(as('ana'), 'workspaces/bA');
    await assertSucceeds(updateDoc(ref, { name: 'Estúdio' }));
    await assertFails(updateDoc(ref, { 'members.bia': 'member' }));
    await assertFails(updateDoc(ref, { members: { ana: 'owner' } }));
    await assertFails(updateDoc(ref, { type: 'personal' }));
    await assertFails(updateDoc(ref, { baseCurrency: 'USD' }));
    await assertFails(updateDoc(ref, { name: 'x'.repeat(81) }));
    await assertFails(deleteDoc(ref));
    await assertFails(updateDoc(doc(as('caio'), 'workspaces/bA'), { name: 'Meu' }));
    await assertFails(updateDoc(doc(as('caio'), 'workspaces/bA'), { 'members.caio': 'owner' }));
  });
});

describe('formato do dinheiro', () => {
  const invalid: [string, Data][] = [
    ['amountMinor decimal', { ...tx, amountMinor: 19.9 }],
    ['amountMinor texto', { ...tx, amountMinor: '1990' }],
    ['amountMinor ausente', { kind: 'expense', currency: 'BRL' }],
    ['currency fora da lista', { ...tx, currency: 'USD' }],
    ['currency em minúsculas', { ...tx, currency: 'brl' }],
    ['currency ausente', { kind: 'expense', amountMinor: 1990 }],
    ['kind desconhecido', { ...tx, kind: 'gift' }],
  ];
  it.each(invalid)('nega lançamento com %s (criação e atualização)', async (_name, data) => {
    const db = as('ana');
    await assertFails(setDoc(doc(db, 'workspaces/pA/transactions/t2'), data));
    await assertFails(setDoc(doc(db, 'workspaces/pA/transactions/t1'), data));
  });

  it('aceita inteiro em BRL e valida dinheiro também nas outras coleções', async () => {
    const db = as('ana');
    await assertSucceeds(
      updateDoc(doc(db, 'workspaces/pA/transactions/t1'), { amountMinor: 2500 }),
    );
    await assertFails(updateDoc(doc(db, 'workspaces/pA/transactions/t1'), { amountMinor: 25.5 }));
    await assertFails(updateDoc(doc(db, 'workspaces/pA/transactions/t1'), { currency: 'USD' }));
    await assertSucceeds(setDoc(doc(db, 'workspaces/pA/recurring/r1'), { ...tx, name: 'Luz' }));
    await assertFails(setDoc(doc(db, 'workspaces/pA/recurring/r2'), { amountMinor: 9.99 }));
    await assertFails(setDoc(doc(db, 'workspaces/pA/debts/d2'), { currency: 'EUR' }));
  });
});

describe('dados escritos só pelo backend', () => {
  it.each(backendOnly)('dona lê, mas não cria, atualiza nem apaga %s', async (path) => {
    const db = as('ana');
    await assertSucceeds(getDoc(doc(db, path)));
    await assertFails(setDoc(doc(db, `${parent(path)}/novo`), { plan: 'founder' }));
    await assertFails(setDoc(doc(db, path), { plan: 'lifetime' }));
    await assertFails(updateDoc(doc(db, path), { plan: 'lifetime' }));
    await assertFails(deleteDoc(doc(db, path)));
  });
});

describe('links (livro CPF↔CNPJ)', () => {
  it('membro dos dois espaços lê, consulta, cria, converte e apaga', async () => {
    const db = as('ana');
    await assertSucceeds(getDoc(doc(db, 'links/l1')));
    const both = [where('workspaceId', '==', 'bA'), where('fundingWorkspaceId', '==', 'pA')];
    await assertSucceeds(getDocs(query(collection(db, 'links'), ...both)));
    await assertSucceeds(setDoc(doc(db, 'links/l2'), { ...link, kind: 'withdrawal' }));
    await assertSucceeds(updateDoc(doc(db, 'links/l1'), { kind: 'capital_contribution' }));
    await assertSucceeds(deleteDoc(doc(db, 'links/l1')));
  });

  it('membro de só um dos espaços não lê nem grava', async () => {
    const db = as('caio');
    await assertFails(getDoc(doc(db, 'links/l1')));
    await assertFails(getDoc(doc(db, 'links/invertido')));
    await assertFails(getDocs(query(collection(db, 'links'), where('workspaceId', '==', 'bA'))));
    await assertFails(setDoc(doc(db, 'links/l2'), link));
    await assertFails(updateDoc(doc(db, 'links/l1'), { kind: 'reimbursement' }));
    await assertFails(deleteDoc(doc(db, 'links/l1')));
  });

  it('nega vínculo com espaço alheio, formato inválido e troca de espaço', async () => {
    const db = as('ana');
    for (const change of [
      { fundingWorkspaceId: 'pB' },
      { fundingWorkspaceId: 'bA' },
      { fundingWorkspaceId: 'inexistente' },
      { kind: 'gift' },
      { amountMinor: 50.5 },
      { currency: 'USD' },
    ]) {
      await assertFails(setDoc(doc(db, 'links/l2'), { ...link, ...change }));
    }
    await assertFails(
      updateDoc(doc(db, 'links/l1'), { workspaceId: 'pA', fundingWorkspaceId: 'bA' }),
    );
    await assertFails(updateDoc(doc(db, 'links/l1'), { amountMinor: 1.5 }));
  });
});
