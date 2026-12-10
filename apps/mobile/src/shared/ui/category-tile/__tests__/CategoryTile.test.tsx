import { render, screen } from '@testing-library/react-native';
import { CategoryTile, type CategoryTileProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

const hidden = { includeHiddenElements: true };

describe.each<ThemeMode>(['personal', 'business'])('CategoryTile no modo %s', (mode) => {
  const { color, category } = themes[mode];
  const show = (props: Partial<CategoryTileProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <CategoryTile name="mercado" category="market" {...props} />
      </ThemeProvider>,
    );

  it.each([
    ['default', 40, 12, 16],
    ['small', 28, 8, 13],
  ] as const)('o tamanho %s tem lado %i e raio %i', async (size, side, borderRadius, fontSize) => {
    await show({ size });
    expect(screen.getByTestId('category-tile', hidden)).toHaveStyle({
      width: side,
      height: side,
      borderRadius,
      backgroundColor: category.market,
    });
    expect(screen.getByText('M', hidden)).toHaveStyle({ color: color.text, fontSize });
  });

  it('a inicial vem do nome sem espaços, com acento, e fica fora do leitor de tela', async () => {
    await show({ name: '  água', category: 'home' });
    expect(screen.getByText('Á', hidden)).toBeTruthy();
    expect(screen.queryByText('Á')).toBeNull();
  });
});
