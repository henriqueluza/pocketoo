import { render, screen } from '@testing-library/react-native';
import { ProgressBar, type ProgressBarProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('ProgressBar no modo %s', (mode) => {
  const { color, category } = themes[mode];
  const show = (props: Partial<ProgressBarProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <ProgressBar label="Mercado" value={0.82} {...props} />
      </ThemeProvider>,
    );

  it('tem trilho de 10, preenchimento no acento e anuncia o percentual', async () => {
    await show();
    const bar = screen.getByRole('progressbar', { name: 'Mercado' });
    expect(bar).toHaveStyle({ height: 10, borderRadius: 999, backgroundColor: color.surface });
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 100, now: 82 });
    expect(screen.getByTestId('progress-fill')).toHaveStyle({
      width: '82%',
      backgroundColor: color.accent,
    });
  });

  it('usa a cor da categoria', async () => {
    await show({ category: 'market' });
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ backgroundColor: category.market });
  });

  it.each([
    [0, 0],
    [1.4, 100],
    [-0.2, 0],
    [Number.NaN, 0],
    [Number.POSITIVE_INFINITY, 100],
  ])('o valor %p vira %p%%', async (value, percent) => {
    await show({ value });
    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ now: percent });
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ width: `${percent}%` });
  });
});
