import { fireEvent, render, screen } from '@testing-library/react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { TabBar } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

const routes = ['index', 'cards', 'summaries', 'more'].map((name) => ({ name, key: name }));
const LABELS = ['Início', 'Cartões', 'Resumos', 'Mais'] as const;

describe.each<ThemeMode>(['personal', 'business'])('TabBar no modo %s', (mode) => {
  const { color, type } = themes[mode];
  const navigateToTab = jest.fn();
  const show = (bottom = 0) => {
    // Só o que a barra usa das props do navegador.
    const props = {
      state: { index: 1, routes },
      emitter: { emit: () => ({ defaultPrevented: false }) },
      navigateToTab,
      insets: { top: 0, right: 0, bottom, left: 0 },
    } as unknown as BottomTabBarProps;
    return render(
      <I18nProvider>
        <ThemeProvider initialMode={mode}>
          <TabBar {...props} />
        </ThemeProvider>
      </I18nProvider>,
    );
  };
  const tab = (name: string) => screen.getByRole('tab', { name });
  const register = () => screen.getByRole('button', { name: 'Registrar gasto' });

  beforeEach(() => navigateToTab.mockClear());

  it('rotula as abas e o botão central e anuncia só a aba atual como selecionada', async () => {
    await show();
    for (const label of LABELS) expect(tab(label)).toHaveAccessibleName(label);
    expect(screen.getAllByRole('tab', { selected: true })).toEqual([tab('Cartões')]);
    expect(screen.getAllByRole('tab', { selected: false })).toHaveLength(3);
    expect(register()).toHaveAccessibleName('Registrar gasto');
  });

  it('navega para outra aba e ignora o toque na atual', async () => {
    await show();
    await fireEvent.press(tab('Cartões'));
    expect(navigateToTab).not.toHaveBeenCalled();
    await fireEvent.press(tab('Mais'));
    expect(navigateToTab).toHaveBeenCalledWith('more');
  });

  it('tem barra de 84, botão central de 60 elevado 18 e alvos de 48 ou mais', async () => {
    await show();
    expect(tab('Início').parent).toHaveStyle({ minHeight: 84, paddingBottom: 0 });
    expect(register()).toHaveStyle({ width: 60, height: 60, marginTop: -18, borderRadius: 999 });
    for (const label of LABELS) expect(tab(label)).toHaveStyle({ minHeight: 48, width: 64 });
  });

  it('reserva a área segura inferior', async () => {
    await show(32);
    expect(tab('Início').parent).toHaveStyle({ paddingBottom: 32 });
  });

  it('usa o estilo `tab`, com o segundo peso na aba atual, e as cores do modo', async () => {
    await show();
    const { fontSize, lineHeight, fontVariant } = type.tab;
    expect(screen.getByText('Início')).toHaveStyle({
      ...{ fontSize, lineHeight, fontVariant, color: color.muted },
      ...{ fontWeight: '600', fontFamily: 'Inter_600SemiBold' },
    });
    expect(screen.getByText('Cartões')).toHaveStyle({
      ...{ fontSize, lineHeight, color: color.text },
      ...{ fontWeight: '700', fontFamily: 'Inter_700Bold' },
    });
    expect(register()).toHaveStyle({ backgroundColor: color.accent });
  });
});
