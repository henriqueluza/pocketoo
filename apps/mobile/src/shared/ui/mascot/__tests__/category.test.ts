import { mascotForCategory } from '..';
import { themes } from '@/shared/ui/theme';

it('cada categoria padrão tem o seu mascote, e Outros não tem', () => {
  const keys = Object.keys(themes.personal.category) as (keyof typeof themes.personal.category)[];

  expect(Object.fromEntries(keys.map((key) => [key, mascotForCategory(key)]))).toStrictEqual({
    home: 'casa',
    market: 'mercado',
    restaurants: 'restaurantes',
    transport: 'transporte',
    subscriptions: 'assinaturas',
    leisure: 'lazer-sorvete',
    health: 'saude',
    events: 'eventos',
    shopping: 'compras',
    other: undefined,
  });
});
