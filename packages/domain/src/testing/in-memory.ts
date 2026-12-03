import type { Link, LinkId, UserId, Workspace, WorkspaceId } from '../entities';
import type {
  Clock,
  LinkRepository,
  WorkspaceRepository,
  WorkspaceScopedRepository,
} from '../ports';

/** Relógio parado em um instante, que o teste adianta quando precisa. */
export class FixedClock implements Clock {
  constructor(private current: Date) {}

  now(): Date {
    return new Date(this.current);
  }

  set(instant: Date): void {
    this.current = new Date(instant);
  }
}

export class InMemoryWorkspaceRepository implements WorkspaceRepository {
  private readonly items = new Map<WorkspaceId, Workspace>();

  async getById(id: WorkspaceId): Promise<Workspace | null> {
    return this.items.get(id) ?? null;
  }

  async listByMember(userId: UserId): Promise<Workspace[]> {
    return [...this.items.values()].filter((workspace) => Object.hasOwn(workspace.members, userId));
  }

  async save(workspace: Workspace): Promise<void> {
    this.items.set(workspace.id, workspace);
  }
}

/** Serve a todos os agregados de dentro de um espaço: `new InMemoryScopedRepository<Account>()`. */
export class InMemoryScopedRepository<
  T extends { id: string; workspaceId: WorkspaceId },
> implements WorkspaceScopedRepository<T> {
  private readonly byWorkspace = new Map<WorkspaceId, Map<string, T>>();

  async getById(workspaceId: WorkspaceId, id: T['id']): Promise<T | null> {
    return this.byWorkspace.get(workspaceId)?.get(id) ?? null;
  }

  async list(workspaceId: WorkspaceId): Promise<T[]> {
    return [...(this.byWorkspace.get(workspaceId)?.values() ?? [])];
  }

  async save(entity: T): Promise<void> {
    const items = this.byWorkspace.get(entity.workspaceId) ?? new Map<string, T>();
    items.set(entity.id, entity);
    this.byWorkspace.set(entity.workspaceId, items);
  }

  async delete(workspaceId: WorkspaceId, id: T['id']): Promise<void> {
    this.byWorkspace.get(workspaceId)?.delete(id);
  }
}

export class InMemoryLinkRepository implements LinkRepository {
  private readonly items = new Map<LinkId, Link>();

  async getById(id: LinkId): Promise<Link | null> {
    return this.items.get(id) ?? null;
  }

  async listByWorkspace(workspaceId: WorkspaceId): Promise<Link[]> {
    return [...this.items.values()].filter(
      (link) => link.fromWorkspaceId === workspaceId || link.toWorkspaceId === workspaceId,
    );
  }

  async save(link: Link): Promise<void> {
    this.items.set(link.id, link);
  }

  async delete(id: LinkId): Promise<void> {
    this.items.delete(id);
  }
}
