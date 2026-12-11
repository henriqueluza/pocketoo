import { fireEvent, render, screen } from '@testing-library/react-native';
import { Button, type ButtonProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Button no modo %s', (mode) => {
  const { color } = themes[mode];
  const show = (props: Partial<ButtonProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <Button label="Salvar gasto" onPress={() => {}} {...props} />
      </ThemeProvider>,
    );
  const button = () => screen.getByRole('button', { name: 'Salvar gasto' });
  const text = () => screen.getByText('Salvar gasto');
  const face = () => text().parent;

  it.each([
    ['primary', color.accent, color.accent, color.bg],
    ['outline', 'transparent', color.accent, color.accent],
    ['danger', color.danger, color.danger, color.bg],
  ] as const)('a variante %s usa as cores do tema', async (variant, background, border, ink) => {
    await show({ variant });
    expect(face()).toHaveStyle({ backgroundColor: background, borderColor: border });
    expect(text()).toHaveStyle({ color: ink });
  });

  it('o principal tem 56 de altura e o pequeno, 44 dentro de um alvo de 48', async () => {
    await show();
    expect(button()).toHaveStyle({ minHeight: 56, minWidth: 48 });
    expect(face()).toHaveStyle({ minHeight: 56 });

    await show({ size: 'small' });
    expect(button()).toHaveStyle({ minHeight: 48, alignSelf: 'flex-start' });
    expect(face()).toHaveStyle({ minHeight: 44 });
    expect(text()).toHaveStyle({ fontSize: 15 });
  });

  it('responde ao toque', async () => {
    const onPress = jest.fn();
    await show({ onPress });
    await fireEvent.press(button());
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(button()).toBeEnabled();
  });

  it('desabilitado é anunciado, fica cinza e não responde', async () => {
    const onPress = jest.fn();
    await show({ onPress, disabled: true, variant: 'danger' });
    await fireEvent.press(button());
    expect(onPress).not.toHaveBeenCalled();
    expect(button()).toBeDisabled();
    expect(face()).toHaveStyle({ backgroundColor: color.surface });
    expect(text()).toHaveStyle({ color: color.placeholder });
  });
});
