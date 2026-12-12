import { itensDoGrupo, ITENS } from '../model/menu';

const ids = (grupo: Parameters<typeof itensDoGrupo>[0], empresa: boolean) =>
  itensDoGrupo(grupo, empresa).map((item) => item.id);

it('Eventos da empresa só aparece para quem tem o espaço Empresa', () => {
  expect(ids('organizar', false)).not.toContain('eventos');
  expect(ids('organizar', true)).toContain('eventos');
});

it('oculta itens de telas ainda não disponíveis', () => {
  const itens = ITENS.map((item) => (item.id === 'fixos' ? { ...item, disponivel: false } : item));
  expect(itensDoGrupo('organizar', true, itens).map((item) => item.id)).not.toContain('fixos');
  expect(ids('privacidade', true)).toEqual(['dados']);
});
