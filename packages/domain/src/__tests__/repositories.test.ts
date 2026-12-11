import { describe, expect, it } from '@jest/globals';
import {
  FixedClock,
  InMemoryLinkRepository,
  InMemoryScopedRepository,
  InMemoryWorkspaceRepository,
  Money,
} from '../index';
import type * as Domain from '../index';

const brl = (cents: number) => Money.of(cents, 'BRL');

const personal: Domain.Workspace = {
  id: 'w-pessoal',
  type: 'personal',
  name: 'Pessoal',
  baseCurrency: 'BRL',
  members: { 'u-1': 'owner' },
};
const business: Domain.Workspace = {
  ...personal,
  id: 'w-empresa',
  type: 'business',
  name: 'Empresa',
};
const inBusiness = { workspaceId: business.id };

const wallet: Domain.Account = { ...inBusiness, id: 'a-1', type: 'wallet', name: 'Carteira' };
const category: Domain.Category = {
  ...inBusiness,
  id: 'c-1',
  name: 'Buffet',
  mascot: 'chef',
  color: '#F4A261',
  custom: true,
};
const project: Domain.Project = { ...inBusiness, id: 'p-1', name: 'Casamento' };
const transaction: Domain.Transaction = {
  ...inBusiness,
  id: 't-1',
  kind: 'income',
  amount: brl(90000),
  date: '2026-12-01',
  accountId: wallet.id,
};
const invoice: Domain.Invoice = {
  ...inBusiness,
  id: 'i-1',
  accountId: 'a-cartao',
  month: '2026-12',
  total: brl(10000),
  status: 'open',
};
const recurring: Domain.Recurring = {
  ...inBusiness,
  id: 'r-1',
  kind: 'subscription',
  name: 'Streaming',
  amount: brl(3990),
  dayOfMonth: 10,
  categoryId: category.id,
  active: true,
};
const debt: Domain.Debt = {
  ...inBusiness,
  id: 'd-1',
  name: 'Empréstimo',
  principal: brl(50000),
  schedule: [{ dueDate: '2026-12-10', amount: brl(50000) }],
};
const budget: Domain.Budget = { ...inBusiness, id: '2026-12', byCategory: {} };
const link: Domain.Link = {
  id: 'l-1',
  kind: 'reimbursable',
  fromWorkspaceId: personal.id,
  toWorkspaceId: business.id,
  amount: brl(30000),
  date: '2026-12-03',
};

/** Grava e lê de volta pela porta; só compila se a porta aceita aquele agregado. */
async function roundTrip<T extends { id: string; workspaceId: string }>(
  repository: Domain.WorkspaceScopedRepository<T>,
  entity: T,
): Promise<T | null> {
  await repository.save(entity);
  return repository.getById(entity.workspaceId, entity.id);
}

describe('repositório em memória de agregado de um espaço', () => {
  it('serve à porta de cada agregado', async () => {
    const accounts: Domain.AccountRepository = new InMemoryScopedRepository<Domain.Account>();
    const categories: Domain.CategoryRepository = new InMemoryScopedRepository<Domain.Category>();
    const projects: Domain.ProjectRepository = new InMemoryScopedRepository<Domain.Project>();
    const transactions: Domain.TransactionRepository =
      new InMemoryScopedRepository<Domain.Transaction>();
    const invoices: Domain.InvoiceRepository = new InMemoryScopedRepository<Domain.Invoice>();
    const recurrings: Domain.RecurringRepository = new InMemoryScopedRepository<Domain.Recurring>();
    const debts: Domain.DebtRepository = new InMemoryScopedRepository<Domain.Debt>();
    const budgets: Domain.BudgetRepository = new InMemoryScopedRepository<Domain.Budget>();

    expect(await roundTrip(accounts, wallet)).toBe(wallet);
    expect(await roundTrip(categories, category)).toBe(category);
    expect(await roundTrip(projects, project)).toBe(project);
    expect(await roundTrip(transactions, transaction)).toBe(transaction);
    expect(await roundTrip(invoices, invoice)).toBe(invoice);
    expect(await roundTrip(recurrings, recurring)).toBe(recurring);
    expect(await roundTrip(debts, debt)).toBe(debt);
    expect(await roundTrip(budgets, budget)).toBe(budget);
  });

  it('isola os espaços, substitui pelo id e exclui', async () => {
    const repository: Domain.AccountRepository = new InMemoryScopedRepository<Domain.Account>();
    const personalWallet: Domain.Account = { ...wallet, workspaceId: personal.id };
    await repository.save(wallet);
    await repository.save(personalWallet);
    await repository.save({ ...wallet, name: 'Carteira nova' });

    expect(await repository.list(business.id)).toEqual([{ ...wallet, name: 'Carteira nova' }]);
    expect(await repository.getById(personal.id, wallet.id)).toBe(personalWallet);
    expect(await repository.getById('w-outro', wallet.id)).toBeNull();

    await repository.delete(business.id, wallet.id);

    expect(await repository.list(business.id)).toEqual([]);
    expect(await repository.list(personal.id)).toEqual([personalWallet]);
  });
});

describe('repositórios em memória de espaços e de vínculos', () => {
  it('lista só os espaços em que a pessoa é membro', async () => {
    const repository: Domain.WorkspaceRepository = new InMemoryWorkspaceRepository();
    await repository.save(personal);
    await repository.save({ ...business, members: { 'u-2': 'member' } });

    expect(await repository.getById(personal.id)).toBe(personal);
    expect(await repository.getById('w-inexistente')).toBeNull();
    expect(await repository.listByMember('u-1')).toEqual([personal]);
    expect(await repository.listByMember('toString')).toEqual([]);
  });

  it('mostra o vínculo aos dois espaços e a mais nenhum', async () => {
    const repository: Domain.LinkRepository = new InMemoryLinkRepository();
    await repository.save(link);

    expect(await repository.listByWorkspace(personal.id)).toEqual([link]);
    expect(await repository.listByWorkspace(business.id)).toEqual([link]);
    expect(await repository.listByWorkspace('w-outro')).toEqual([]);

    await repository.delete(link.id);

    expect(await repository.getById(link.id)).toBeNull();
  });
});

describe('FixedClock', () => {
  it('devolve o instante fixado até o teste adiantar', () => {
    const start = new Date('2026-12-03T12:00:00Z');
    const fixed = new FixedClock(start);
    const clock: Domain.Clock = fixed;

    clock.now().setFullYear(2000);
    expect(clock.now()).toEqual(start);

    fixed.set(new Date('2026-12-04T12:00:00Z'));
    expect(clock.now().toISOString()).toBe('2026-12-04T12:00:00.000Z');
  });
});
