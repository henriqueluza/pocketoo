import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Card, type CardProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Card no modo %s', (mode) => {
  const { color } = themes[mode];
  const show = (props: CardProps) =>
    render(
      <ThemeProvider initialMode={mode}>
        <Card testID="card" {...props}>
          <Text>conteúdo</Text>
        </Card>
      </ThemeProvider>,
    );

  it.each([
    ['default', color.bg, color.border],
    ['soft', color.accentSoft, color.accentSoft],
    ['highlight', color.accent, color.accent],
  ] as const)('a variante %s usa fundo e contorno do tema', async (variant, fill, border) => {
    await show({ variant });
    expect(screen.getByText('conteúdo')).toBeOnTheScreen();
    expect(screen.getByTestId('card')).toHaveStyle({
      backgroundColor: fill,
      borderColor: border,
      borderWidth: 1,
      borderRadius: mode === 'personal' ? 20 : 16,
      padding: 20,
    });
  });

  it('sem variante é o padrão e aceita estilo de quem usa', async () => {
    await show({ style: { gap: 8 } });
    expect(screen.getByTestId('card')).toHaveStyle({ backgroundColor: color.bg, gap: 8 });
  });
});
