export type Grupo = 'organizar' | 'app' | 'privacidade';

export interface ItemDoMenu {
  readonly id: string;
  readonly grupo: Grupo;
  /** Rota do Expo Router. */
  readonly rota: string;
  /** Valor fixo à direita (chave no namespace `mais`). */
  readonly valor?: string;
  /** Aparece só para quem tem o espaço Empresa. */
  readonly soEmpresa?: boolean;
  /** Configuração: `false` oculta o item enquanto a tela não existe. */
  readonly disponivel: boolean;
}

export const ITENS: readonly ItemDoMenu[] = [
  { id: 'categorias', grupo: 'organizar', rota: '/workspaces/categories', disponivel: true },
  {
    id: 'eventos',
    grupo: 'organizar',
    rota: '/workspaces/events',
    soEmpresa: true,
    disponivel: true,
  },
  { id: 'fixos', grupo: 'organizar', rota: '/recurring', disponivel: true },
  { id: 'dividas', grupo: 'organizar', rota: '/debts', disponivel: true },
  { id: 'importar', grupo: 'organizar', rota: '/import', disponivel: true },
  { id: 'lembretes', grupo: 'app', rota: '/notifications/settings', disponivel: true },
  { id: 'bloqueio', grupo: 'app', rota: '/auth/unlock', disponivel: true },
  { id: 'ajuda', grupo: 'app', rota: '/settings/help', disponivel: true },
  {
    id: 'dados',
    grupo: 'privacidade',
    rota: '/settings/data',
    valor: 'valores.dados',
    disponivel: true,
  },
  // Ainda sem rota no esqueleto: fica oculto até a tela existir.
  { id: 'termos', grupo: 'privacidade', rota: '/settings/terms', disponivel: false },
];

export const GRUPOS: readonly Grupo[] = ['organizar', 'app', 'privacidade'];

/** Itens visíveis de um grupo, na ordem do menu. */
export function itensDoGrupo(
  grupo: Grupo,
  temEmpresa: boolean,
  itens: readonly ItemDoMenu[] = ITENS,
): ItemDoMenu[] {
  return itens.filter(
    (item) => item.grupo === grupo && item.disponivel && (temEmpresa || !item.soEmpresa),
  );
}
