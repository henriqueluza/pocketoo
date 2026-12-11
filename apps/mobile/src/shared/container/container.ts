/** Identifica uma dependência e carrega o tipo dela. Duas chaves com o mesmo nome são distintas. */
export interface Token<T> {
  readonly name: string;
  /** Só existe no tipo; nunca é lido. */
  readonly __type?: T;
}

export function createToken<T>(name: string): Token<T> {
  return Object.freeze({ name });
}

export interface Resolver {
  resolve<T>(token: Token<T>): T;
}

export type Factory<T> = (resolver: Resolver) => T;

export interface Registry {
  register<T>(token: Token<T>, factory: Factory<T>): void;
}

/** Módulo de registro: o que cada feature (ou adapter de `shared`) exporta para entrar no container. */
export type DependencyModule = (registry: Registry) => void;

/**
 * Monta o container a partir dos módulos de registro. Depois de montado ele só resolve:
 * não há registro em tempo de execução. Cada dependência é criada na primeira resolução e reaproveitada.
 */
export function createContainer(modules: readonly DependencyModule[] = []): Resolver {
  const factories = new Map<Token<unknown>, Factory<unknown>>();
  const instances = new Map<Token<unknown>, unknown>();
  const resolving = new Set<Token<unknown>>();

  const registry: Registry = {
    register(token, factory) {
      if (factories.has(token)) throw new Error(`Dependência já registrada: ${token.name}`);
      factories.set(token, factory);
    },
  };

  const resolver: Resolver = {
    resolve<T>(token: Token<T>): T {
      if (instances.has(token)) return instances.get(token) as T;
      const factory = factories.get(token);
      if (!factory) throw new Error(`Dependência não registrada: ${token.name}`);
      if (resolving.has(token)) throw new Error(`Dependência circular: ${token.name}`);
      resolving.add(token);
      try {
        const instance = factory(resolver) as T;
        instances.set(token, instance);
        return instance;
      } finally {
        resolving.delete(token);
      }
    },
  };

  for (const registerModule of modules) registerModule(registry);
  return resolver;
}
