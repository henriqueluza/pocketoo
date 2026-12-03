import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { imagensDosMascotes } from '../imagens.generated';

const raiz = join(__dirname, '../../../../..');
const pasta = join(raiz, 'assets/mascotes');
const fontes = readdirSync(join(raiz, '../../docs/design/mascotes')).map((f) => f.slice(0, -4));

it('registra todos os mascotes do design', () => {
  expect(Object.keys(imagensDosMascotes).sort()).toEqual(fontes.sort());
});

it.each([40, 44, 56, 96])('tem cada mascote em %i nas escalas 1x, 2x e 3x', (tamanho) => {
  for (const nome of fontes) {
    for (const [sufixo, escala] of [
      ['', 1],
      ['@2x', 2],
      ['@3x', 3],
    ] as const) {
      const webp = readFileSync(join(pasta, `${nome}-${tamanho}${sufixo}.webp`));
      // Largura e altura no cabeçalho VP8 (WebP com perdas, sem alfa).
      const lados = [webp.readUInt16LE(26) & 0x3fff, webp.readUInt16LE(28) & 0x3fff];
      expect(lados).toEqual([tamanho * escala, tamanho * escala]);
    }
  }
});

it('não aumenta o app em mais de 1,5 MB', () => {
  const bytes = readdirSync(pasta).reduce((total, f) => total + statSync(join(pasta, f)).size, 0);
  expect(bytes).toBeLessThanOrEqual(1_500_000);
});
