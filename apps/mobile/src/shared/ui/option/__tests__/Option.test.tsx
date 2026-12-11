import { fireEvent, render, screen } from '@testing-library/react-native';
import { Option, type OptionProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Option no modo %s', (mode) => {
  const { color } = themes[mode];
  const show = (props: Partial<OptionProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <Option label="Mercado" selected={false} onPress={() => {}} {...props} />
      </ThemeProvider>,
    );

  it('é um checkbox desmarcado por padrão, com a marca quadrada', async () => {
    await show();
    const option = screen.getByRole('checkbox', { name: 'Mercado' });
    expect(option).not.toBeChecked();
    expect(screen.queryByTestId('checkbox-tick', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByTestId('checkbox-box', { includeHiddenElements: true })).toHaveStyle({
      borderRadius: 8,
    });
  });

  it('marcada: estado lido, fundo suave, borda e marca no acento', async () => {
    await show({ selected: true });
    const option = screen.getByRole('checkbox', { name: 'Mercado' });
    expect(option).toBeChecked();
    expect(option).toHaveStyle({ backgroundColor: color.accentSoft, borderColor: color.accent });
    expect(screen.getByTestId('checkbox-box', { includeHiddenElements: true })).toHaveStyle({
      backgroundColor: color.accent,
    });
    expect(screen.getByTestId('checkbox-tick', { includeHiddenElements: true })).toBeTruthy();
  });

  it('radio: papel radio e marca redonda', async () => {
    await show({ kind: 'radio', selected: true });
    const option = screen.getByRole('radio', { name: 'Mercado' });
    expect(option).toBeChecked();
    expect(screen.getByTestId('checkbox-box', { includeHiddenElements: true })).toHaveStyle({
      borderRadius: 999,
    });
  });

  it('o rótulo usa o token option do kit (16/22, peso 600)', async () => {
    await show();
    expect(screen.getByText('Mercado')).toHaveStyle({
      fontSize: 16,
      lineHeight: 22,
      fontWeight: '600',
    });
  });

  it('o subtítulo aparece e é lido junto com o rótulo', async () => {
    await show({ subtitle: 'Toda a família' });
    expect(screen.getByText('Toda a família')).toBeTruthy();
    expect(screen.getByRole('checkbox', { name: 'Mercado, Toda a família' })).toBeTruthy();
  });

  it('o toque chama onPress; desabilitada, não', async () => {
    const onPress = jest.fn();
    const { rerender } = await show({ onPress });
    await fireEvent.press(screen.getByRole('checkbox'));
    expect(onPress).toHaveBeenCalledTimes(1);
    await rerender(
      <ThemeProvider initialMode={mode}>
        <Option label="Mercado" selected={false} onPress={onPress} disabled />
      </ThemeProvider>,
    );
    await fireEvent.press(screen.getByRole('checkbox'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
