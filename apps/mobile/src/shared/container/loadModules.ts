import type { DependencyModule } from './container';

/** O que o `require.context` devolve: a lista de arquivos e a função que carrega cada um. */
export interface ModuleContext {
  keys(): string[];
  (key: string): unknown;
}

/** Carrega cada arquivo encontrado e devolve o `register` que ele exporta. */
export function loadModules(context: ModuleContext): DependencyModule[] {
  return context.keys().map((key) => {
    const { register } = context(key) as { register?: DependencyModule };
    if (typeof register !== 'function') throw new Error(`Módulo sem export "register": ${key}`);
    return register;
  });
}
