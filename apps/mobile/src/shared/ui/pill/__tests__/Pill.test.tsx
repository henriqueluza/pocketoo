import { render, screen } from '@testing-library/react-native';
import { Pill, type PillProps } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Pill no modo %s', (mode) => {
  const { color, type } = themes[mode];
  const show = (props: PillProps) =>
    render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <Pill {...props} />
        </ThemeProvider>
      </I18nProvider>,
    );

  it.each([
    ['warn', '82%', 'Atenção: 82%', color.warnInk],
    ['over', 'Passou', 'Acima do limite: Passou', color.overInk],
    ['neutral', 'Pago', 'Pago', color.muted],
  ] as const)('o tom %s é lido com o estado', async (tone, label, spoken, ink) => {
    await show({ tone, label });
    expect(screen.getByLabelText(spoken)).toBe(screen.getByText(label));
    expect(screen.getByText(label)).toHaveStyle({ color: ink, fontFamily: type.pill.fontFamily });
  });

  it.each([
    ['warn', color.warnBg],
    ['over', color.overBg],
    ['neutral', color.surface],
  ] as const)('o tom %s tem o fundo do tema, arredondado', async (tone, background) => {
    await show({ tone, label: 'x' });
    expect(screen.getByText('x').parent).toHaveStyle({
      backgroundColor: background,
      borderRadius: 999,
    });
  });
});
