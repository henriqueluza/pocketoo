import { createContainer, createToken, type DependencyModule } from '../container';
import { loadModules, type ModuleContext } from '../loadModules';

function fakeContext(files: Record<string, unknown>): ModuleContext {
  return Object.assign((key: string) => files[key], { keys: () => Object.keys(files) });
}

const A = createToken<string>('A');
const B = createToken<string>('B');

it('devolve o register de cada arquivo, prontos para o container', () => {
  const registerA: DependencyModule = (registry) => registry.register(A, () => 'a');
  const registerB: DependencyModule = (registry) => registry.register(B, (r) => `${r.resolve(A)}b`);
  const context = fakeContext({
    './b/register.ts': { register: registerB },
    './a/register.ts': { register: registerA },
  });
  expect(createContainer(loadModules(context)).resolve(B)).toBe('ab');
});

it('sem nenhum arquivo, devolve lista vazia', () => {
  expect(loadModules(fakeContext({}))).toEqual([]);
});

it('falha com o nome do arquivo quando ele não exporta register', () => {
  const context = fakeContext({ './a/register.ts': { registrar: () => {} } });
  expect(() => loadModules(context)).toThrow('Módulo sem export "register": ./a/register.ts');
});
