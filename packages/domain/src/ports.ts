import type {
  Account,
  Budget,
  Category,
  Debt,
  Invoice,
  Link,
  LinkId,
  Project,
  Recurring,
  Transaction,
  UserId,
  Workspace,
  WorkspaceId,
} from './entities';

/** Fonte da hora atual, para que as regras não chamem `new Date()` direto. */
export interface Clock {
  now(): Date;
}

export interface WorkspaceRepository {
  getById(id: WorkspaceId): Promise<Workspace | null>;
  listByMember(userId: UserId): Promise<Workspace[]>;
  save(workspace: Workspace): Promise<void>;
}

/** Forma comum dos repositórios de agregados que vivem dentro de um espaço. */
export interface WorkspaceScopedRepository<T extends { id: string; workspaceId: WorkspaceId }> {
  getById(workspaceId: WorkspaceId, id: T['id']): Promise<T | null>;
  list(workspaceId: WorkspaceId): Promise<T[]>;
  /** Cria ou substitui pelo par `workspaceId` + `id`. */
  save(entity: T): Promise<void>;
  delete(workspaceId: WorkspaceId, id: T['id']): Promise<void>;
}

export type AccountRepository = WorkspaceScopedRepository<Account>;
export type CategoryRepository = WorkspaceScopedRepository<Category>;
export type ProjectRepository = WorkspaceScopedRepository<Project>;
export type TransactionRepository = WorkspaceScopedRepository<Transaction>;
export type InvoiceRepository = WorkspaceScopedRepository<Invoice>;
export type RecurringRepository = WorkspaceScopedRepository<Recurring>;
export type DebtRepository = WorkspaceScopedRepository<Debt>;
export type BudgetRepository = WorkspaceScopedRepository<Budget>;

export interface LinkRepository {
  getById(id: LinkId): Promise<Link | null>;
  /** Vínculos em que o espaço aparece de qualquer um dos lados. */
  listByWorkspace(workspaceId: WorkspaceId): Promise<Link[]>;
  save(link: Link): Promise<void>;
  delete(id: LinkId): Promise<void>;
}
