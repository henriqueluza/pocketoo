import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { themes, type ThemeMode, type ThemeTokens } from '..';

const doc = readFileSync(
  resolve(__dirname, '../../../../../../../docs/design/pocketoo.md'),
  'utf8',
);
const section = doc.split('## Tokens lidos do Figma (v1')[1]!.split('### Cor')[1]!.split('###')[0]!;
const hexes = (text = '') => text.match(/#[0-9A-F]{6}/g) ?? [];

function documented(mode: ThemeMode) {
  const colors: Record<string, string> = {};
  for (const row of section.split('\n').filter((line) => line.startsWith('| `'))) {
    const [, names, first, second] = row.split('|');
    const values = mode === 'business' && hexes(second).length ? hexes(second) : hexes(first);
    names!.match(/\w+/g)!.forEach((name, i) => (colors[name] = values[i]!));
  }
  return colors;
}

const MODES = ['personal', 'business'] as const;

it.each(MODES)('o modo %s tem todas as cores do documento, com os mesmos valores', (mode) => {
  expect(themes[mode].color).toEqual(documented(mode));
  const categories = section.split('\n').find((line) => line.startsWith('Categorias'));
  expect(Object.values(themes[mode].category)).toEqual(hexes(categories));
});

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}

type Color = keyof ThemeTokens['color'];
// Texto → fundos em que o design o usa. `placeholder` fica de fora: ver o teste abaixo.
const PAIRS: [Color, Color[]][] = [
  ['text', ['bg', 'surface', 'accentSoft', 'barNeutral']],
  ['muted', ['bg', 'surface', 'accentSoft']],
  ['accent', ['bg']],
  ['bg', ['accent']],
  ['onAccentMuted', ['accent']],
  ['accentInk', ['accentSoft']],
  ['positive', ['bg']],
  ['danger', ['bg']],
  ['warnInk', ['warnBg']],
  ['overInk', ['overBg']],
];

it.each(MODES)('o modo %s passa em contraste AA nos pares texto/fundo usados', (mode) => {
  const { color, category } = themes[mode];
  const pairs = [
    ...PAIRS.flatMap(([ink, grounds]) => grounds.map((ground) => [ink, ground, color[ground]])),
    ...Object.entries(category).map(([name, fill]) => ['text', name, fill]),
  ] as [Color, string, string][];
  const failing = pairs.filter(([ink, , fill]) => contrast(color[ink], fill) < 4.5);
  expect(failing).toEqual([]);
});

// Exceção conhecida: o valor do Figma não chega a 4,5:1. Se o design corrigir, mova para PAIRS.
it('placeholder fica abaixo de AA no valor atual do Figma (3,3:1 no branco)', () => {
  expect(contrast(themes.personal.color.placeholder, themes.personal.color.bg)).toBeCloseTo(3.3, 1);
});
