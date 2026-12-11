import { Money } from '@pocketoo/domain';
import { render, screen } from '@testing-library/react-native';
import { LimitRow, type LimitRowProps } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

const brl = (minor: number) => Money.of(minor, 'BRL');
const plain = (text: string) => text.replace(/\u00a0/g, ' ');

describe.each<ThemeMode>(['personal', 'business'])('LimitRow no modo %s', (mode) => {
  const { category, height } = themes[mode];
  const show = (props: Partial<LimitRowProps> = {}) =>
    render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <LimitRow
            name="Mercado"
            category="market"
            spent={brl(82000)}
            limit={brl(100000)}
            {...props}
          />
        </ThemeProvider>
      </I18nProvider>,
    );

  it('mostra nome, gasto e limite e a barra na cor da categoria', async () => {
    await show();
    expect(screen.getByText('Mercado', { exact: true })).toBeTruthy();
    expect(screen.getByText(/R\$ 820,00/, { normalizer: plain })).toHaveTextContent(
      'R$ 820,00 / R$ 1.000,00',
      { normalizer: plain },
    );
    expect(screen.getByTestId('progress-fill')).toHaveStyle({
      width: '82%',
      backgroundColor: category.market,
    });
  });

  it('tem a altura da linha de limite', async () => {
    await show();
    expect(screen.getByLabelText(/^Mercado, gasto/)).toHaveStyle({ minHeight: height.limitRow });
  });

  it('o leitor de tela ouve os valores por extenso e o estado da pílula', async () => {
    await show({ pill: { tone: 'warn', label: '82%' } });
    expect(
      screen.getByLabelText(
        'Mercado, gasto de 820 reais em um limite de 1.000 reais, Atenção: 82%',
      ),
    ).toBeTruthy();
  });

  it('sem pílula, a linha não fala de estado', async () => {
    await show({ spent: brl(12050), limit: brl(100000) });
    expect(
      screen.getByLabelText(
        'Mercado, gasto de 120 reais e 50 centavos em um limite de 1.000 reais',
      ),
    ).toBeTruthy();
  });

  it('passou do limite: pílula "over" e barra cheia', async () => {
    await show({ spent: brl(130000), pill: { tone: 'over', label: 'Passou' } });
    expect(screen.getByLabelText(/Acima do limite: Passou$/)).toBeTruthy();
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ width: '100%' });
  });

  it('limite zero com gasto enche a barra; sem gasto, fica vazia', async () => {
    const { rerender } = await show({ limit: brl(0) });
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ width: '100%' });
    await rerender(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <LimitRow name="Mercado" category="market" spent={brl(0)} limit={brl(0)} />
        </ThemeProvider>
      </I18nProvider>,
    );
    expect(screen.getByTestId('progress-fill')).toHaveStyle({ width: '0%' });
  });
});
