import type { TextStyle } from 'react-native';
import type { FontName } from './fonts';
import type { ThemeMode } from './theme';

export interface TextToken {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly fontWeight: '400' | '500' | '600' | '700';
  /** Papel da fonte; `fontFamily` é o arquivo do papel no peso do estilo. */
  readonly family: 'text' | 'rounded';
  readonly fontFamily: FontName;
  /** Algarismos tabulares: todo número ocupa a mesma largura. */
  readonly fontVariant: NonNullable<TextStyle['fontVariant']>;
  /** Segundo peso do estilo: rótulo (`body`), destaque (`bubble`), link (`label`), aba ativa. */
  readonly altWeight?: TextToken['fontWeight'];
  readonly altFontFamily?: FontName;
  readonly letterSpacing?: number;
  /** Centavos, menores e em `muted`. */
  readonly cents?: {
    readonly fontSize: number;
    readonly fontWeight: '500';
    readonly fontFamily: FontName;
  };
}

type Extra = Partial<TextToken>;

const textFonts = {
  '400': 'Inter_400Regular',
  '500': 'Inter_500Medium',
  '600': 'Inter_600SemiBold',
  '700': 'Inter_700Bold',
} as const;

// A arredondada só existe em 700, o único peso dos títulos do modo Pessoal.
const fontFor = (family: TextToken['family'], weight: TextToken['fontWeight']): FontName =>
  family === 'rounded' ? 'Nunito_700Bold' : textFonts[weight];

const style = (
  fontSize: number,
  lineHeight: number,
  fontWeight: TextToken['fontWeight'],
  extra?: Extra,
): TextToken => {
  const family = extra?.family ?? 'text';
  return {
    ...{ fontSize, lineHeight, fontWeight, family, ...extra },
    fontFamily: fontFor(family, fontWeight),
    fontVariant: ['tabular-nums'],
    ...(extra?.altWeight && { altFontFamily: fontFor(family, extra.altWeight) }),
  };
};

const cents = (fontSize: number): Extra => ({
  cents: { fontSize, fontWeight: '500', fontFamily: textFonts['500'] },
});

function typography(mode: ThemeMode) {
  // Títulos: arredondada 700 no Pessoal; família de texto 600 na Empresa.
  const title = (fontSize: number, lineHeight: number) =>
    mode === 'personal'
      ? style(fontSize, lineHeight, '700', { family: 'rounded' })
      : style(fontSize, lineHeight, '600');
  const tab = style(12, 16, '600', { altWeight: '700' });
  return {
    amountXL: style(34, 38, '600', { letterSpacing: -0.7, ...cents(20.4) }),
    amountL: style(22, 27, '600', cents(13.2)),
    question: title(26, 31.2),
    wordmark: title(24, 29),
    titleCompany: style(20, 27, '700'),
    entry: style(20, 27, '600'),
    section: title(18, 22),
    button: style(16, 22, '700'),
    option: style(16, 22, '600'),
    body: style(15, 20, '600', { altWeight: '400' }),
    bubble: style(15, 21.8, '400', { altWeight: '700' }),
    label: style(14, 19, '400', { altWeight: '600' }),
    support: style(14, 20.3, '400'),
    caption: style(13, 18, '400'),
    pill: tab,
    tab,
  };
}

export type Typography = Readonly<ReturnType<typeof typography>>;

export const type: Readonly<Record<ThemeMode, Typography>> = {
  personal: typography('personal'),
  business: typography('business'),
};
