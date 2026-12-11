import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Columns } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Columns no modo %s', (mode) => {
  const { color } = themes[mode];

  it('divide em colunas iguais com divisória só entre elas', async () => {
    await render(
      <ThemeProvider initialMode={mode}>
        <Columns>
          <Text>Entrou</Text>
          <Text>Saiu</Text>
          <Text>Sobrou</Text>
        </Columns>
      </ThemeProvider>,
    );
    const columns = screen.getAllByTestId('column');
    expect(columns).toHaveLength(3);
    expect(columns[0]).toHaveStyle({ flex: 1 });
    expect(columns[0]).not.toHaveStyle({ borderLeftWidth: 1 });
    for (const column of columns.slice(1)) {
      expect(column).toHaveStyle({
        flex: 1,
        paddingLeft: 17,
        borderLeftWidth: 1,
        borderLeftColor: color.navBorder,
      });
    }
    expect(screen.getByText('Sobrou')).toBeTruthy();
  });
});
