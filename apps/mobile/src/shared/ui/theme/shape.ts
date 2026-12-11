import type { ThemeMode } from './theme';

// "Forma e espaço" de "Tokens lidos do Figma (v1)". O teste compara este arquivo com o documento.
function shape(cardRadius: number) {
  return {
    radius: {
      ...{ card: cardRadius, entry: 18, option: 18, notice: 16, tile: 12, tileSmall: 8 },
      ...{ field: 12, checkbox: 8, full: 999, bubble: 20, bubbleTail: 6 },
    },
    height: {
      ...{ header: 44, toggle: 48, toggleSegment: 40, button: 56, buttonSmall: 44 },
      ...{ formField: 52, fieldRow: 52, entryRow: 56, entryRowCompact: 50, limitRow: 78 },
      ...{ progressBar: 10, quizStep: 6, tabBar: 84, registerButton: 60, registerRaise: 18 },
    },
    space: { screenMargin: 20, block: 20, formSection: 24 },
    card: { borderWidth: 1, padding: 20 },
    icon: { size: 24, fieldArrow: 18, strokeWidth: 2 },
    // Lado do mascote → raio do canto ("Mascotes" do documento).
    mascot: { 40: 12, 44: 14, 56: 16, 96: 24 },
    touchTarget: 48,
  } as const;
}

export type Shape = Readonly<ReturnType<typeof shape>>;

export const shapes: Readonly<Record<ThemeMode, Shape>> = {
  personal: shape(20),
  business: shape(16),
};
