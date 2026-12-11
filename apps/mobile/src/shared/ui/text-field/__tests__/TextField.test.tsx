import { fireEvent, render, screen } from '@testing-library/react-native';
import { TextField, type TextFieldProps } from '..';
import { RecordField } from '../../record-field';
import { Chip } from '../../chip';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Campos e chips no modo %s', (mode) => {
  const { color, height } = themes[mode];
  const wrap = async (ui: React.ReactElement) =>
    render(<ThemeProvider initialMode={mode}>{ui}</ThemeProvider>);
  const field = async (props: Partial<TextFieldProps> = {}) =>
    await wrap(<TextField label="Descrição" placeholder="Ex.: padaria" {...props} />);

  it('campo: rótulo, altura 52 e fundo surface em repouso', async () => {
    await field();
    expect(screen.getByText('Descrição')).toBeTruthy();
    expect(screen.getByLabelText('Descrição')).toHaveStyle({
      minHeight: height.formField,
      backgroundColor: color.surface,
    });
  });

  it('campo: foco pinta a borda de accent e volta ao sair', async () => {
    await field();
    const input = screen.getByLabelText('Descrição');
    await fireEvent(input, 'focus');
    expect(screen.getByLabelText('Descrição')).toHaveStyle({
      borderColor: color.accent,
      backgroundColor: color.bg,
    });
    await fireEvent(input, 'blur');
    expect(screen.getByLabelText('Descrição')).toHaveStyle({ borderColor: 'transparent' });
  });

  it('campo: dica aparece e é ligada ao campo', async () => {
    await field({ hint: 'Opcional' });
    expect(screen.getByText('Opcional')).toBeTruthy();
    expect(screen.getByLabelText('Descrição').props['aria-describedby']).toBeTruthy();
  });

  it('campo: erro troca a dica, vira alerta e marca o campo inválido', async () => {
    await field({ hint: 'Opcional', error: 'Informe a descrição' });
    expect(screen.queryByText('Opcional')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('Informe a descrição');
    expect(screen.getByLabelText('Descrição')).toHaveStyle({ borderColor: color.danger });
    expect(screen.getByLabelText('Descrição').props['aria-invalid']).toBe(true);
  });

  it('campo grande de registro: 82, borda accent e leitura pelo rótulo', async () => {
    const onChangeText = jest.fn();
    await wrap(<RecordField label="Gasto" placeholder="Quanto?" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByLabelText('Gasto'), 'padaria 12');
    expect(onChangeText).toHaveBeenCalledWith('padaria 12');
    expect(screen.getByTestId('record-field')).toHaveStyle({
      minHeight: 82,
      borderColor: color.accent,
    });
  });

  it('chip: marcado em accent, desmarcado em surface, estado pressionado lido', async () => {
    const onPress = jest.fn();
    const { rerender } = await wrap(<Chip label="Hoje" selected={false} onPress={onPress} />);
    const chip = screen.getByRole('button', { name: 'Hoje' });
    expect(chip).toHaveStyle({ backgroundColor: color.surface });
    expect(chip.props['aria-pressed']).toBe(false);
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
    await rerender(
      <ThemeProvider initialMode={mode}>
        <Chip label="Hoje" selected onPress={onPress} />
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Hoje' })).toHaveStyle({
      backgroundColor: color.accent,
    });
  });

  it('chip: texto em peso 600 (type.label alt), como o .chip do kit', async () => {
    await wrap(<Chip label="Hoje" selected={false} onPress={jest.fn()} />);
    const { type } = themes[mode];
    expect(screen.getByText('Hoje')).toHaveStyle({
      fontFamily: type.label.altFontFamily,
      fontWeight: '600',
    });
  });
});
