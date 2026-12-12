/** Os cinco passos do tutorial, na ordem. `alvo` é o id do elemento real destacado na tela. */
export const PASSOS = [
  { id: 'espacos', alvo: 'espacos', rota: '/' },
  { id: 'registrar', alvo: 'registrar', rota: '/' },
  { id: 'limites', alvo: 'limites', rota: '/' },
  { id: 'cartoes', alvo: 'cartoes', rota: '/cards' },
  { id: 'resumos', alvo: 'resumos', rota: '/summaries' },
] as const;

export type PassoId = (typeof PASSOS)[number]['id'];

/** Temas da Ajuda (captura 17): `rota` é a tela que o tema explica. */
export const TEMAS = [
  { id: 'registrar', icone: 'mic', rota: '/transactions/new' },
  { id: 'limites', icone: 'chart', rota: '/limits' },
  { id: 'espacos', icone: 'swap', rota: '/workspaces/settlement' },
  { id: 'cartoes', icone: 'card', rota: '/cards/statement' },
  { id: 'importar', icone: 'file', rota: '/import' },
] as const;
