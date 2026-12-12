import { HABITOS, METAS, PROBLEMAS } from '../data/perguntas';
import {
  alternar,
  centavosDe,
  limparNome,
  respostasDe,
  RESPOSTAS_VAZIAS,
  textoDe,
} from '../model/quiz';

it('sem perfil ou sem quiz, tudo vazio e válido (nenhuma pergunta é obrigatória)', () => {
  expect(respostasDe(undefined)).toEqual(RESPOSTAS_VAZIAS);
  expect(respostasDe({ quiz: 'x' })).toEqual(RESPOSTAS_VAZIAS);
});

it('descarta o que não é opção conhecida e valor fora do limite', () => {
  const r = respostasDe({
    quiz: {
      problemas: ['misturo', 'inventado'],
      habito: 'xyz',
      metas: 'reserva',
      metaMensalMinor: 1.5,
      empresa: { nome: 'Ateliê', ramo: 'eventos', dinheiroProprio: 'x' },
      semEmpresa: 'sim',
    },
  });
  expect(r).toEqual({
    ...RESPOSTAS_VAZIAS,
    problemas: ['misturo'],
    empresa: { nome: 'Ateliê', ramo: 'eventos', dinheiroProprio: null },
  });
});

it('perguntas e opções vêm do arquivo de dados, com ids únicos', () => {
  for (const p of [PROBLEMAS, HABITOS, METAS]) {
    expect(new Set(p.opcoes.map((o) => o.id)).size).toBe(p.opcoes.length);
  }
  expect([PROBLEMAS.passo, HABITOS.passo, METAS.passo]).toEqual([2, 3, 4]);
});

it('alterna opções', () => {
  expect(alternar(['a'], 'b')).toEqual(['a', 'b']);
  expect(alternar(['a', 'b'], 'a')).toEqual(['b']);
});

it.each([
  ['200,00', 20000],
  ['200', 20000],
  ['1.200,5', 120050],
  ['R$ 0,99', 99],
  ['', null],
  ['0', null],
  ['abc', null],
])('centavosDe(%j) = %j', (texto, esperado) => {
  expect(centavosDe(texto)).toBe(esperado);
});

it('formata centavos para o campo e limpa o nome', () => {
  expect(textoDe(20005)).toBe('200,05');
  expect(textoDe(null)).toBe('');
  expect(limparNome(`  ${'a'.repeat(100)} `)).toHaveLength(80);
});
