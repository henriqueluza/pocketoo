import { fireEvent, render, screen } from '@testing-library/react-native';
import { Header, type HeaderProps } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Header no modo %s', (mode) => {
  const { color, type } = themes[mode];
  const show = (props: Partial<HeaderProps> = {}) =>
    render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <Header title="Novo gasto" {...props} />
        </ThemeProvider>
      </I18nProvider>,
    );

  it('mostra o título como cabeçalho, com a fonte do modo, e nenhum botão', async () => {
    await show();
    expect(screen.getByRole('heading', { name: 'Novo gasto' })).toHaveStyle({
      color: color.text,
      fontFamily: type.section.fontFamily,
      fontSize: 18,
      textAlign: 'center',
    });
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    ['back', 'Voltar'],
    ['close', 'Fechar'],
  ] as const)('o botão %s tem rótulo, alvo de 48 e responde', async (kind, name) => {
    const onPress = jest.fn();
    await show({ leading: { kind, onPress } });
    const button = screen.getByRole('button', { name });
    expect(button).toHaveStyle({ minWidth: 48, minHeight: 48 });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('a ação em texto usa o acento, tem alvo de 48 e responde', async () => {
    const onPress = jest.fn();
    await show({ action: { label: 'Pular', onPress } });
    const button = screen.getByRole('button', { name: 'Pular' });
    expect(button).toHaveStyle({ minWidth: 48, minHeight: 48 });
    expect(screen.getByText('Pular')).toHaveStyle({ color: color.accent, fontSize: 14 });
    await fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
