import { fireEvent, render, screen } from '@testing-library/react-native';
import { TextLink } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('TextLink no modo %s', (mode) => {
  it('é um link com rótulo, alvo de 48, cor de acento e responde ao toque', async () => {
    const onPress = jest.fn();
    await render(
      <ThemeProvider initialMode={mode}>
        <TextLink label="Ver todos" onPress={onPress} />
      </ThemeProvider>,
    );
    const link = screen.getByRole('link', { name: 'Ver todos' });
    expect(link).toHaveStyle({ minHeight: 48, minWidth: 48 });
    expect(screen.getByText('Ver todos')).toHaveStyle({
      color: themes[mode].color.accent,
      fontFamily: 'Inter_600SemiBold',
    });
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
