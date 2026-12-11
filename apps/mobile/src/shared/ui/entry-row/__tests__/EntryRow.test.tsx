import { Money } from '@pocketoo/domain';
import { render, screen } from '@testing-library/react-native';
import { EntryRow, type EntryRowProps } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

const plain = (text: string) => text.replace(/\u00a0/g, ' ');

describe.each<ThemeMode>(['personal', 'business'])('EntryRow no modo %s', (mode) => {
  const { color, height } = themes[mode];
  const show = (props: Partial<EntryRowProps> = {}) =>
    render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <EntryRow
            name="Padaria"
            categoryName="Restaurantes"
            category="restaurants"
            subtitle="Hoje"
            amount={Money.of(4250, 'BRL')}
            {...props}
          />
        </ThemeProvider>
      </I18nProvider>,
    );

  it('saída: valor na cor do texto, sem "+", e leitura por extenso', async () => {
    await show();
    expect(screen.getByText('R$ 42,50', { normalizer: plain })).toHaveStyle({ color: color.text });
    expect(screen.getByLabelText('Padaria, Hoje, 42 reais e 50 centavos')).toHaveStyle({
      minHeight: height.entryRow,
    });
  });

  it('entrada: "+" e cor positive, lida como entrada', async () => {
    await show({ income: true, amount: Money.of(150000, 'BRL') });
    expect(screen.getByText('+R$ 1.500,00', { normalizer: plain })).toHaveStyle({
      color: color.positive,
    });
    expect(screen.getByLabelText('Padaria, Hoje, entrada de 1.500 reais')).toBeTruthy();
  });

  it('compacta tem 50 e o quadrado pequeno', async () => {
    await show({ compact: true });
    expect(screen.getByLabelText(/^Padaria/)).toHaveStyle({ minHeight: height.entryRowCompact });
    expect(screen.getByTestId('category-tile', { hidden: true })).toHaveStyle({
      width: 28,
      height: 28,
    });
  });

  it('sem subtítulo a leitura não tem vão', async () => {
    await show({ subtitle: undefined });
    expect(screen.getByLabelText('Padaria, 42 reais e 50 centavos')).toBeTruthy();
  });
});
