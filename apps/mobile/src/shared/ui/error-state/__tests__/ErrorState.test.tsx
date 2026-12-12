import { fireEvent, render, screen } from '@testing-library/react-native';
import { ErrorState } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('ErrorState no modo %s', (mode) => {
  const { color, type } = themes[mode];
  const show = (secondary?: { label: string; onPress: () => void }, onRetry = jest.fn()) =>
    render(
      <ThemeProvider initialMode={mode}>
        <ErrorState
          title="Não consegui carregar"
          message="Seus dados estão guardados. Tente de novo em instantes."
          retryLabel="Tentar de novo"
          onRetry={onRetry}
          secondary={secondary}
        />
      </ThemeProvider>,
    );

  it('mostra título, texto e mascote decorativo', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Não consegui carregar' })).toHaveStyle({
      color: color.text,
      fontFamily: type.question.fontFamily,
    });
    expect(screen.getByText(/Seus dados estão guardados/)).toHaveStyle({ color: color.muted });
    expect(screen.getByTestId('mascote', { includeHiddenElements: true })).toBeTruthy();
  });

  it('o título é região viva polida, para o leitor de tela anunciar o erro', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Não consegui carregar' }).props).toMatchObject({
      accessibilityLiveRegion: 'polite',
    });
  });

  it('"Tentar de novo" é um botão com rótulo e dispara a nova tentativa', async () => {
    const onRetry = jest.fn();
    await show(undefined, onRetry);
    fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('a saída secundária é um link e responde ao toque', async () => {
    const onPress = jest.fn();
    await show({ label: 'Ver o que está salvo no celular', onPress });
    fireEvent.press(screen.getByRole('link', { name: 'Ver o que está salvo no celular' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('sem saída secundária, não desenha link', async () => {
    await show();
    expect(screen.queryByRole('link')).toBeNull();
  });
});
