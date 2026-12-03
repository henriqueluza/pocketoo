import { fireEvent, render, screen } from '@testing-library/react-native';
import { FieldRow, type FieldRowProps } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('FieldRow no modo %s', (mode) => {
  const { color, type } = themes[mode];
  const show = (props: Partial<FieldRowProps> = {}) =>
    render(
      <ThemeProvider initialMode={mode}>
        <FieldRow label="Pagamento" value="Pix" onPress={jest.fn()} {...props} />
      </ThemeProvider>,
    );

  it('é um botão só, com rótulo e valor lidos juntos', async () => {
    await show();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Pagamento, Pix' })).toBeOnTheScreen();
  });

  it('tem alvo de 48 ou mais, linha de baixo e seta', async () => {
    await show();
    expect(screen.getByRole('button')).toHaveStyle({
      minHeight: 52,
      borderBottomWidth: 1,
      borderBottomColor: color.rule,
    });
    expect(screen.getByTestId('field-arrow', { includeHiddenElements: true })).toBeTruthy();
  });

  it('o rótulo fica em muted 400 e o valor em text 600', async () => {
    await show();
    expect(screen.getByText('Pagamento')).toHaveStyle({
      color: color.muted,
      fontFamily: type.body.altFontFamily,
      fontSize: 15,
    });
    expect(screen.getByText('Pix')).toHaveStyle({
      color: color.text,
      fontFamily: type.body.fontFamily,
      textAlign: 'right',
    });
  });

  it('a última linha do grupo não tem a linha de baixo', async () => {
    await show({ last: true });
    expect(screen.getByRole('button')).toHaveStyle({ borderBottomWidth: 0 });
  });

  it('responde ao toque na linha inteira', async () => {
    const onPress = jest.fn();
    await show({ onPress });
    await fireEvent.press(screen.getByText('Pagamento'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
