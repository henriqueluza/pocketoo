import { render, screen } from '@testing-library/react-native';
import { Steps, type StepsProps } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Steps no modo %s', (mode) => {
  const { color } = themes[mode];
  const show = (props: StepsProps) =>
    render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <Steps {...props} />
        </ThemeProvider>
      </I18nProvider>,
    );

  it('lê "Passo X de Y" e pinta os passos feitos no acento', async () => {
    await show({ current: 2, total: 5 });
    const bar = screen.getByRole('progressbar', { name: 'Passo 2 de 5' });
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 5, now: 2 });
    expect(screen.getAllByTestId('step-on')).toHaveLength(2);
    expect(screen.getAllByTestId('step-off')).toHaveLength(3);
    expect(screen.getAllByTestId('step-on')[0]).toHaveStyle({
      height: 6,
      borderRadius: 999,
      backgroundColor: color.accent,
    });
    expect(screen.getAllByTestId('step-off')[0]).toHaveStyle({ backgroundColor: color.barNeutral });
  });

  it('limita o passo ao intervalo', async () => {
    await show({ current: 9, total: 3 });
    expect(screen.getByRole('progressbar', { name: 'Passo 3 de 3' })).toBeTruthy();
    expect(screen.queryAllByTestId('step-off')).toHaveLength(0);
  });

  it('sem passos não desenha nada', async () => {
    await show({ current: 1, total: 0 });
    expect(screen.queryAllByTestId('step-on')).toHaveLength(0);
  });
});
