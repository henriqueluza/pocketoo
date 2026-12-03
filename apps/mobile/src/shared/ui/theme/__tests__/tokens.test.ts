import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { themes, type ThemeMode, type ThemeTokens } from '..';

const doc = readFileSync(
  resolve(__dirname, '../../../../../../../docs/design/pocketoo.md'),
  'utf8',
);
const figma = doc.split('## Tokens lidos do Figma (v1')[1]!;
const part = (title: string) => figma.split(`### ${title}`)[1]!.split('###')[0]!;
const section = part('Cor');
const hexes = (text = '') => text.match(/#[0-9A-F]{6}/g) ?? [];

const MODES = ['personal', 'business'] as const;

function documented(mode: ThemeMode) {
  const colors: Record<string, string> = {};
  for (const row of section.split('\n').filter((line) => line.startsWith('| `'))) {
    const [, names, first, second] = row.split('|');
    const values = mode === 'business' && hexes(second).length ? hexes(second) : hexes(first);
    names!.match(/\w+/g)!.forEach((name, i) => (colors[name] = values[i]!));
  }
  return colors;
}

it.each(MODES)('o modo %s tem todas as cores do documento, com os mesmos valores', (mode) => {
  expect(themes[mode].color).toEqual(documented(mode));
  const categories = section.split('\n').find((line) => line.startsWith('Categorias'));
  expect(Object.values(themes[mode].category)).toEqual(hexes(categories));
});

const decimal = (text: string) => Number(text.replace(',', '.').replace('−', '-'));

// "papel_peso" → nome do arquivo, lido da lista de arquivos do documento.
const files = Object.fromEntries(
  [...part('Tipografia').matchAll(/`((Inter|Nunito)_(\d00)\w+)`/g)].map(([, name, font, w]) => [
    `${font === 'Inter' ? 'text' : 'rounded'}_${w}`,
    name,
  ]),
);

function documentedType(mode: ThemeMode) {
  const styles: Record<string, object> = {};
  for (const row of part('Tipografia')
    .split('\n')
    .filter((line) => line.startsWith('| `'))) {
    const [, names, size, weight, usage] = row.split('|') as string[];
    const [fontSize, lineHeight, letterSpacing] = size!.match(/−?\d+(,\d+)?/g)!.map(decimal);
    const rounded = weight!.includes('arredondada');
    const [first, second] = weight!.match(/[4-7]00/g)!;
    const altWeight = second && !rounded ? second : usage!.match(/links em (\d00)/)?.[1];
    const cents = usage!.match(/centavos em ([\d,]+) \/ (\d00)/);
    const fontWeight = rounded && mode === 'business' ? '600' : first;
    const family = rounded && mode === 'personal' ? 'rounded' : 'text';
    const style = {
      ...{ fontSize, lineHeight, fontWeight, family },
      fontFamily: files[`${family}_${fontWeight}`],
      fontVariant: ['tabular-nums'],
      ...(letterSpacing && { letterSpacing }),
      ...(altWeight && { altWeight, altFontFamily: files[`${family}_${altWeight}`] }),
      ...(cents && {
        cents: {
          fontSize: decimal(cents[1]!),
          fontWeight: cents[2],
          fontFamily: files[`text_${cents[2]}`],
        },
      }),
    };
    names!.match(/\w+/g)!.forEach((name) => (styles[name] = style));
  }
  return styles;
}

it.each(MODES)('o modo %s tem a tipografia do documento', (mode) => {
  expect(themes[mode].type).toEqual(documentedType(mode));
});

// Pedir `tabular-nums` só tem efeito se o arquivo da fonte traz o recurso OpenType `tnum`.
// A Nunito não o traz porque os algarismos dela já têm largura única.
it.each(['400Regular', '500Medium', '600SemiBold', '700Bold'])('a Inter %s tem tnum', (weight) => {
  const pkg = dirname(require.resolve('@expo-google-fonts/inter/package.json'));
  expect(readFileSync(resolve(pkg, weight, `Inter_${weight}.ttf`)).includes('tnum')).toBe(true);
});

function documentedShape(mode: ThemeMode) {
  const lines = part('Forma e espaço').split('\n');
  // Na linha que começa com `start`, lê o número escrito depois de cada rótulo.
  const read = (start: string, labels: Record<string, string>) => {
    const line = lines.find((text) => text.startsWith(`- ${start}`))!;
    const entries = Object.entries(labels).map(([name, label]) => {
      return [name, Number(line.match(new RegExp(`${label} ?(\\d+)`))?.[1])];
    });
    return Object.fromEntries(entries);
  };
  const card = mode === 'personal' ? 'cartão' : '\\(Pessoal\\) e';
  return {
    radius: read('Raios', {
      ...{ card, entry: 'registro e opção', option: 'registro e opção', notice: 'aviso' },
      ...{ tile: 'de categoria', tileSmall: 'de categoria \\d+ \\(', field: 'de formulário' },
      ...{ checkbox: 'checkbox', full: 'barras', bubble: 'balão', bubbleTail: 'esquerdo em' },
    }),
    height: read('Alturas', {
      ...{ header: 'cabeçalho', toggle: 'toggle', toggleSegment: 'segmento' },
      ...{ button: 'botão principal', buttonSmall: 'botão pequeno', formField: 'de formulário' },
      ...{ fieldRow: 'linha de campo', entryRow: 'de lançamento', limitRow: 'linha de limite' },
      ...{ entryRowCompact: 'de lançamento \\d+ \\(', progressBar: 'de progresso' },
      ...{ quizStep: 'do quiz', tabBar: 'barra inferior', registerButton: 'central de' },
      registerRaise: 'elevado',
    }),
    space: read('Tela', {
      ...{ screenMargin: 'margem lateral', block: 'lateral \\d+;', formSection: 'blocos \\(' },
    }),
    card: read('Cartão', { borderWidth: 'contorno de', padding: 'preenchimento interno' }),
    icon: read('Ícones', {
      size: 'redondas,',
      fieldArrow: 'redondas, \\d+ \\(',
      strokeWidth: 'de',
    }),
    touchTarget: read('Alvo', { min: 'mínimo de' }).min,
  };
}

it.each(MODES)('o modo %s tem raios, alturas e espaçamento do documento', (mode) => {
  const { radius, height, space, card, icon, touchTarget } = themes[mode];
  expect({ radius, height, space, card, icon, touchTarget }).toEqual(documentedShape(mode));
});

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

const contrast = (a: string, b: string) =>
  (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05);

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
it('placeholder fica abaixo de AA no valor atual do Figma', () => {
  expect(contrast(themes.personal.color.placeholder, themes.personal.color.bg)).toBeLessThan(4.5);
});
