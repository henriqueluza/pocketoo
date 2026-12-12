import { fireEvent, render, screen } from '@testing-library/react-native';
import { EmptyState } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('EmptyState no modo %s', (mode) => {
  const { color, radius } = themes[mode];
  const message = 'Seus limites aparecem aqui depois do primeiro registro.';
  const show = (action?: { label: string; onPress: () => void }, extra = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <EmptyState message={message} action={action} {...extra} />
      </ThemeProvider>,
    );

  it('desenha o cartão tracejado com o texto', async () => {
    await show();
    expect(screen.getByTestId('empty-state')).toHaveStyle({
      borderStyle: 'dashed',
      borderColor: color.control,
      borderRadius: radius.card,
    });
    expect(screen.getByText(message)).toHaveStyle({ color: color.muted });
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('a ação é um link com rótulo e responde ao toque', async () => {
    const onPress = jest.fn();
    await show({ label: 'Trazer gastos de uma planilha', onPress });
    fireEvent.press(screen.getByRole('link', { name: 'Trazer gastos de uma planilha' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('mostra título como cabeçalho e o mascote decorativo', async () => {
    await show(undefined, { title: 'Nada por aqui', mascot: 'carteira' });
    expect(screen.getByRole('heading', { name: 'Nada por aqui' })).toBeTruthy();
    expect(screen.getByTestId('mascote', { includeHiddenElements: true })).toBeTruthy();
  });
});
