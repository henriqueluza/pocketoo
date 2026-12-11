import { createContext, useContext, type ReactNode } from 'react';
import type { Resolver, Token } from './container';

const ContainerContext = createContext<Resolver | null>(null);

export function ContainerProvider(props: { container: Resolver; children: ReactNode }) {
  return <ContainerContext value={props.container}>{props.children}</ContainerContext>;
}

/** Resolve uma dependência do container montado no layout raiz. */
export function useDependency<T>(token: Token<T>): T {
  const container = useContext(ContainerContext);
  if (!container) throw new Error('useDependency precisa de um ContainerProvider acima na árvore.');
  return container.resolve(token);
}
