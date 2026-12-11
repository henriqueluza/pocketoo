import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { BubbleHighlight, MascotBubble, type MascotBubbleProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('MascotBubble no modo %s', (mode) => {
  const { color, radius, type } = themes[mode];
  const show = (props: Partial<MascotBubbleProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <MascotBubble {...props}>
          Restaurantes passou <BubbleHighlight>R$ 55,40</BubbleHighlight> do limite.
        </MascotBubble>
      </ThemeProvider>,
    );

  it.each([
    [undefined, color.accentSoft, color.accentInk],
    ['warn', color.warnBg, color.warnInk],
    ['over', color.overBg, color.overInk],
  ] as const)('no tom %s pinta o fundo, a fala e o link', async (tone, background, ink) => {
    await show({ tone, link: { label: 'Ver o limite', onPress: jest.fn() } });
    expect(screen.getByTestId('mascot-bubble')).toHaveStyle({
      backgroundColor: background,
      borderRadius: radius.bubble,
      borderBottomLeftRadius: radius.bubbleTail,
    });
    expect(screen.getByText(/Restaurantes passou/)).toHaveStyle({
      color: ink,
      fontFamily: type.bubble.fontFamily,
      fontSize: 15,
    });
    expect(screen.getByText('Ver o limite')).toHaveStyle({
      color: ink,
      fontFamily: type.bubble.altFontFamily,
      textDecorationLine: 'underline',
    });
  });

  it('destaca o trecho em negrito', async () => {
    await show();
    expect(screen.getByText('R$ 55,40')).toHaveStyle({
      fontFamily: type.bubble.altFontFamily,
      fontWeight: '700',
    });
  });

  it('o link tem alvo de 48 e responde', async () => {
    const onPress = jest.fn();
    await show({ link: { label: 'Ver o limite', onPress } });
    const link = screen.getByRole('link', { name: 'Ver o limite' });
    expect(link).toHaveStyle({ minHeight: 48, minWidth: 48 });
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('funciona sem link e sem mascote', async () => {
    await show();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByTestId('mascot-bubble')).toHaveStyle({ paddingBottom: 14 });
  });

  it('mostra a imagem recebida de quem usa', async () => {
    await show({ mascot: <Text>mascote</Text> });
    expect(screen.getByText('mascote')).toBeOnTheScreen();
  });
});
