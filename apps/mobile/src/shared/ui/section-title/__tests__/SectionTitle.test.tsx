import { fireEvent, render, screen } from '@testing-library/react-native';
import { SectionTitle, type SectionTitleProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('SectionTitle no modo %s', (mode) => {
  const { color, type } = themes[mode];
  const show = (props: Partial<SectionTitleProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <SectionTitle title="Limites do mês" {...props} />
      </ThemeProvider>,
    );

  it('é um cabeçalho com a fonte do modo e, sem link, tem o respiro de 12', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Limites do mês' })).toHaveStyle({
      color: color.text,
      fontFamily: type.section.fontFamily,
      fontSize: 18,
    });
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByTestId('section-title')).toHaveStyle({ marginBottom: 12 });
  });

  it('o link tem alvo de 48 e responde', async () => {
    const onPress = jest.fn();
    await show({ link: { label: 'Ver todos', onPress } });
    const link = screen.getByRole('link', { name: 'Ver todos' });
    expect(link).toHaveStyle({ minHeight: 48, minWidth: 48 });
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('section-title')).not.toHaveStyle({ marginBottom: 12 });
  });
});
