import { fireEvent, render, screen } from '@testing-library/react-native';
import { Note, type NoteProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Note no modo %s', (mode) => {
  const { color, radius, type } = themes[mode];
  const show = (props: Partial<NoteProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <Note {...props}>Você tem 2 contas a vencer.</Note>
      </ThemeProvider>,
    );

  it.each([
    [undefined, color.accentSoft, color.accentInk],
    ['warn', color.warnBg, color.warnInk],
    ['over', color.overBg, color.overInk],
    ['neutral', color.surface, color.text],
  ] as const)('no tom %s pinta o fundo, o texto e o link', async (tone, background, ink) => {
    await show({ tone, link: { label: 'Ver contas', onPress: jest.fn() } });
    expect(screen.getByTestId('note')).toHaveStyle({
      backgroundColor: background,
      borderRadius: radius.notice,
    });
    expect(screen.getByText(/contas a vencer/)).toHaveStyle({
      color: ink,
      fontFamily: type.bubble.fontFamily,
    });
    expect(screen.getByText('Ver contas')).toHaveStyle({
      color: ink,
      fontFamily: type.bubble.altFontFamily,
      textDecorationLine: 'underline',
    });
  });

  it('o link é um papel de link e responde ao toque', async () => {
    const onPress = jest.fn();
    await show({ link: { label: 'Ver contas', onPress } });
    fireEvent.press(screen.getByRole('link', { name: 'Ver contas' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('sem link não desenha link', async () => {
    await show();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
