import type { ThemeTokens } from '@/shared/ui/theme';
import type { MascotName } from './imagens.generated';

type DefaultCategory = keyof ThemeTokens['category'];

const BY_CATEGORY: Readonly<Partial<Record<DefaultCategory, MascotName>>> = {
  home: 'casa',
  market: 'mercado',
  restaurants: 'restaurantes',
  transport: 'transporte',
  subscriptions: 'assinaturas',
  leisure: 'lazer-sorvete',
  health: 'saude',
  events: 'eventos',
  shopping: 'compras',
};

/** Mascote da categoria padrão; `undefined` quando não há (a tela mostra só a inicial). */
export function mascotForCategory(category: DefaultCategory): MascotName | undefined {
  return BY_CATEGORY[category];
}
