import { render, screen } from '@testing-library/react-native';
import { Checkbox } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Checkbox no modo %s', (mode) => {
  const { color } = themes[mode];
  const opts = { includeHiddenElements: true };

  it('desmarcado: borda de controle, sem marca; quadrado de 24 com canto 8', async () => {
    await render(
      <ThemeProvider initialMode={mode}>
        <Checkbox checked={false} />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('checkbox-box', opts)).toHaveStyle({
      width: 24,
      height: 24,
      borderRadius: 8,
      borderColor: color.control,
    });
    expect(screen.queryByTestId('checkbox-tick', opts)).toBeNull();
  });

  it('marcado e redondo: acento e canto total', async () => {
    await render(
      <ThemeProvider initialMode={mode}>
        <Checkbox checked round />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('checkbox-box', opts)).toHaveStyle({
      borderRadius: 999,
      backgroundColor: color.accent,
    });
    expect(screen.getByTestId('checkbox-tick', opts)).toBeTruthy();
  });
});
