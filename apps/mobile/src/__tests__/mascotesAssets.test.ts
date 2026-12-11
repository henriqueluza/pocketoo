import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const pasta = join(__dirname, '../../assets/mascotes');
const fontes = readdirSync(join(__dirname, '../../../../docs/design/mascotes'));

it.each([40, 44, 56, 96])('tem cada mascote do design em %i nas escalas 1x, 2x e 3x', (tamanho) => {
  expect(fontes).toHaveLength(12);
  for (const fonte of fontes) {
    for (const escala of [1, 2, 3]) {
      const sufixo = escala === 1 ? '' : `@${escala}x`;
      const webp = readFileSync(join(pasta, `${fonte.slice(0, -4)}-${tamanho}${sufixo}.webp`));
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
