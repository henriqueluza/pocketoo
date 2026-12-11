import { fireEvent, render, screen } from '@testing-library/react-native';
import { ModeToggle } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

const NAMES = { personal: 'Pessoal', business: 'Empresa' } as const;

describe.each<[ThemeMode, ThemeMode]>([
  ['personal', 'business'],
  ['business', 'personal'],
])('ModeToggle no modo %s', (mode, other) => {
  const show = () =>
    render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <ModeToggle />
        </ThemeProvider>
      </I18nProvider>,
    );
  const tab = (of: ThemeMode) => screen.getByRole('tab', { name: NAMES[of] });
  const text = (of: ThemeMode) => screen.getByText(NAMES[of]);
  const expectSelected = (on: ThemeMode, off: ThemeMode) => {
    const { color } = themes[on];
    expect(tab(on)).toBeSelected();
    expect(tab(off)).not.toBeSelected();
    expect(text(on).parent).toHaveStyle({ backgroundColor: color.accent });
    expect(text(on)).toHaveStyle({ color: color.bg });
    expect(text(off).parent).not.toHaveStyle({ backgroundColor: color.accent });
    expect(text(off)).toHaveStyle({ color: color.muted });
  };

  it('anuncia o modo ativo e pinta o segmento com o acento dele', async () => {
    await show();
    expectSelected(mode, other);
  });

  it('tem trilho e alvos de 48, com segmento de 40', async () => {
    await show();
    expect(tab(mode).parent).toHaveStyle({
      minHeight: 48,
      backgroundColor: themes[mode].color.surface,
    });
    expect(tab(mode).parent).toHaveProp('aria-label', 'Modo');
    for (const of of [mode, other]) {
      expect(tab(of)).toHaveStyle({ minHeight: 48, flex: 1 });
      expect(text(of).parent).toHaveStyle({ minHeight: 40 });
    }
  });

  it('troca o modo do tema ao tocar no outro segmento', async () => {
    await show();
    await fireEvent.press(tab(other));
    expectSelected(other, mode);
    await fireEvent.press(tab(other));
    expectSelected(other, mode);
  });
});
