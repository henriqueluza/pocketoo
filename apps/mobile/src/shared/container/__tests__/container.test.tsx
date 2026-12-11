import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import {
  ContainerProvider,
  createContainer,
  createToken,
  useDependency,
  type DependencyModule,
} from '..';

interface Clock {
  now(): number;
}
const CLOCK = createToken<Clock>('Clock');
const GREETING = createToken<string>('Greeting');

const clockModule: DependencyModule = (registry) =>
  registry.register(CLOCK, () => ({ now: () => 42 }));
const greetingModule: DependencyModule = (registry) =>
  registry.register(GREETING, (resolver) => `agora: ${resolver.resolve(CLOCK).now()}`);

it('resolve o que os módulos registraram, em qualquer ordem de carga', () => {
  const container = createContainer([greetingModule, clockModule]);
  expect(container.resolve(GREETING)).toBe('agora: 42');
});

it('cria cada dependência uma vez só, na primeira resolução', () => {
  const factory = jest.fn(() => ({ now: () => 1 }));
  const container = createContainer([(registry) => registry.register(CLOCK, factory)]);
  expect(factory).not.toHaveBeenCalled();
  expect(container.resolve(CLOCK)).toBe(container.resolve(CLOCK));
  expect(factory).toHaveBeenCalledTimes(1);
});

it('recusa dependência não registrada, registrada duas vezes ou circular', () => {
  expect(() => createContainer().resolve(CLOCK)).toThrow('Dependência não registrada: Clock');
  expect(() => createContainer([clockModule, clockModule])).toThrow(
    'Dependência já registrada: Clock',
  );
  const circular = createContainer([
    (registry) => registry.register(GREETING, (resolver) => resolver.resolve(GREETING)),
  ]);
  expect(() => circular.resolve(GREETING)).toThrow('Dependência circular: Greeting');
});

it('trata chaves com o mesmo nome como dependências distintas', () => {
  const other = createToken<Clock>('Clock');
  const container = createContainer([clockModule]);
  expect(() => container.resolve(other)).toThrow('Dependência não registrada: Clock');
});

function Greeting() {
  return <Text>{useDependency(GREETING)}</Text>;
}

it('entrega a dependência aos componentes abaixo do provider', async () => {
  await render(
    <ContainerProvider container={createContainer([clockModule, greetingModule])}>
      <Greeting />
    </ContainerProvider>,
  );
  expect(screen.getByText('agora: 42')).toBeOnTheScreen();
});

it('falha com mensagem clara fora do provider', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(render(<Greeting />)).rejects.toThrow(
    'useDependency precisa de um ContainerProvider',
  );
});
