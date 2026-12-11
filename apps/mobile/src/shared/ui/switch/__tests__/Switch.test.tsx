import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated } from 'react-native';
import { Switch } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Switch no modo %s', (mode) => {
  const { color } = themes[mode];
  const show = (value: boolean, onValueChange = jest.fn(), disabled = false) =>
    render(
      <ThemeProvider initialMode={mode}>
        <Switch
          label="Avisar limites"
          value={value}
          onValueChange={onValueChange}
          disabled={disabled}
        />
      </ThemeProvider>,
    );

  afterEach(() => jest.restoreAllMocks());

  it('é um switch com nome e estado lidos pelo leitor de tela', async () => {
    await show(false);
    const sw = screen.getByRole('switch', { name: 'Avisar limites' });
    expect(sw).not.toBeChecked();
    expect(screen.getByTestId('switch-track')).toHaveStyle({
      width: 48,
      height: 28,
      backgroundColor: color.control,
    });
  });

  it('ligado: trilho no acento', async () => {
    await show(true);
    expect(screen.getByRole('switch')).toBeChecked();
    expect(screen.getByTestId('switch-track')).toHaveStyle({ backgroundColor: color.accent });
  });

  it('o toque pede o valor oposto; desabilitado, não', async () => {
    const onValueChange = jest.fn();
    const { unmount } = await show(false, onValueChange);
    await fireEvent.press(screen.getByRole('switch'));
    expect(onValueChange).toHaveBeenCalledWith(true);
    await unmount();
    const off = jest.fn();
    await show(true, off, true);
    await fireEvent.press(screen.getByRole('switch'));
    expect(off).not.toHaveBeenCalled();
  });

  const flip = async (reduce: boolean) => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
    const timing = jest.spyOn(Animated, 'timing');
    const { rerender } = await show(false);
    await act(async () => {});
    timing.mockClear();
    await rerender(
      <ThemeProvider initialMode={mode}>
        <Switch label="Avisar limites" value onValueChange={() => {}} />
      </ThemeProvider>,
    );
    return timing;
  };

  it('com "reduzir movimento", a bolinha vai direto ao lugar, sem animar', async () => {
    expect(await flip(true)).not.toHaveBeenCalled();
  });

  it('sem "reduzir movimento", a bolinha desliza', async () => {
    expect(await flip(false)).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 20 }),
    );
  });
});
