import { shapes, type Shape } from './shape';
import { type, type Typography } from './typography';

/** Os dois modos de `docs/design/pocketoo.md`: Pessoal (CPF) e Empresa (CNPJ). */
export type ThemeMode = 'personal' | 'business';

// Valores de "Tokens lidos do Figma (v1)". O teste compara este arquivo com o documento.
const shared = {
  bg: '#FFFFFF',
  surface: '#F1F2F4',
  border: '#E8E8EA',
  rule: '#F1F1F3',
  navBorder: '#EEEFF1',
  optionBorder: '#E1E3E6',
  control: '#C9CCD1',
  text: '#1B1D1F',
  muted: '#5C6064',
  placeholder: '#8A8E93',
  positive: '#2F7A45',
  danger: '#C41C29',
  warnBg: '#FFF4CC',
  warnInk: '#6B4E00',
  overBg: '#FFEDEA',
  overInk: '#831C1E',
  barNeutral: '#E4E6EA',
};

/** Quadrado cheio da categoria, com a inicial em `text`. */
const category = {
  home: '#FF8A3D',
  market: '#1FB57F',
  restaurants: '#EC4C8C',
  transport: '#5C95F5',
  subscriptions: '#A97CF5',
  leisure: '#FFC233',
  health: '#F25555',
  events: '#2BB5A8',
  shopping: '#9CCB3B',
  other: '#E9ECF1',
};

type Accent = Record<'accent' | 'accentSoft' | 'accentInk' | 'onAccentMuted', string>;

export interface ThemeTokens extends Shape {
  readonly color: Readonly<typeof shared & Accent>;
  readonly category: Readonly<typeof category>;
  readonly type: Typography;
}

const tokens = (mode: ThemeMode, accent: Accent): ThemeTokens => ({
  color: { ...shared, ...accent },
  category,
  type: type[mode],
  ...shapes[mode],
});

export const themes: Readonly<Record<ThemeMode, ThemeTokens>> = {
  personal: tokens('personal', {
    accent: '#B83A63',
    accentSoft: '#FCE4EC',
    accentInk: '#7A1F3F',
    onAccentMuted: '#FDE7EF',
  }),
  business: tokens('business', {
    accent: '#1F6F68',
    accentSoft: '#DDF1EE',
    accentInk: '#0E3F3A',
    onAccentMuted: '#DDF1EE',
  }),
};
