import { Money } from '@pocketoo/domain';
import { render, screen } from '@testing-library/react-native';
import { MoneyAmount, type MoneyAmountProps } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { Card, type CardProps } from '@/shared/ui/card';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

const brl = (minor: number) => Money.of(minor, 'BRL');
// O `Intl` separa o símbolo do número com um espaço não separável.
const plain = (text: string) => text.replace(/ /g, ' ');

describe.each<ThemeMode>(['personal', 'business'])('MoneyAmount no modo %s', (mode) => {
  const { color, type } = themes[mode];
  const show = (props: Partial<MoneyAmountProps> = {}, variant?: CardProps['variant']) => {
    const amount = <MoneyAmount amount={brl(124830)} size="xl" {...props} />;
    return render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          {variant ? <Card variant={variant}>{amount}</Card> : amount}
        </ThemeProvider>
      </I18nProvider>,
    );
  };
  const whole = () => screen.getByText(/R\$/, { normalizer: plain });

  it.each([
    ['xl', type.amountXL, 34, 20.4, 6],
    ['l', type.amountL, 22, 13.2, 4],
  ] as const)(
    'no tamanho %s tem centavos menores e apagados',
    async (size, token, big, small, marginTop) => {
      await show({ size });
      expect(whole()).toHaveTextContent('R$ 1.248,30', { normalizer: plain });
      expect(whole()).toHaveStyle({
        fontSize: big,
        fontFamily: token.fontFamily,
        color: color.text,
        marginTop,
      });
      expect(screen.getByText(',30')).toHaveStyle({
        fontSize: small,
        fontFamily: token.cents?.fontFamily,
        color: color.muted,
      });
    },
  );

  it.each([
    [undefined, color.text, color.muted],
    ['default', color.text, color.muted],
    ['soft', color.accentInk, color.accentInk],
    ['highlight', color.bg, color.onAccentMuted],
  ] as const)('no cartão %s usa as cores do fundo', async (variant, ink, cents) => {
    await show({}, variant);
    expect(whole()).toHaveStyle({ color: ink });
    expect(screen.getByText(',30')).toHaveStyle({ color: cents });
  });
});

describe('MoneyAmount no leitor de tela', () => {
  const show = (amount: Money) =>
    render(
      <I18nProvider>
        <ThemeProvider>
          <MoneyAmount amount={amount} size="l" />
        </ThemeProvider>
      </I18nProvider>,
    );

  it.each([
    [124830, '1.248 reais e 30 centavos'],
    [-5540, 'menos 55 reais e 40 centavos'],
    [0, '0 reais'],
    [100, '1 real'],
    [-101, 'menos 1 real e 1 centavo'],
    [1, '1 centavo'],
    [-30, 'menos 30 centavos'],
    [200, '2 reais'],
    [100_000_000, '1.000.000 de reais'],
    [100_000_100, '1.000.001 reais'],
  ])('lê %p centavos como "%s"', async (minor, spoken) => {
    await show(brl(minor));
    expect(screen.getByLabelText(spoken)).toBeOnTheScreen();
  });

  it('mantém o sinal no texto de um valor negativo', async () => {
    await show(brl(-5540));
    expect(screen.getByText(/R\$/)).toHaveTextContent('-R$ 55,40', { normalizer: plain });
  });

  it('em outra moeda deixa o texto formatado, sem falar em reais', async () => {
    await show(Money.of(1000, 'JPY'));
    const text = screen.getByText(/1\.000/);
    expect(text).toHaveTextContent('JP¥ 1.000', { normalizer: plain });
    expect(text.props['aria-label']).toBeUndefined();
  });
});
