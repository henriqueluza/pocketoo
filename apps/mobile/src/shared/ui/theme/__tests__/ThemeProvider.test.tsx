import { fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import { ThemeProvider, themes, useTheme, type ThemeMode } from '..';

const label = (mode: ThemeMode) => (themes[mode] === themes.business ? 'empresa' : 'pessoal');

function Probe() {
  const { mode, tokens, setMode } = useTheme();
  return (
    <Pressable onPress={() => setMode('business')}>
      <Text>{`modo ${mode}, tokens de ${tokens === themes[mode] ? label(mode) : 'outro modo'}`}</Text>
    </Pressable>
  );
}

it('começa no modo Pessoal e troca para o modo Empresa com os tokens dele', async () => {
  await render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByText('modo personal, tokens de pessoal')).toBeOnTheScreen();

  await fireEvent.press(screen.getByText(/modo personal/));
  expect(screen.getByText('modo business, tokens de empresa')).toBeOnTheScreen();
});

it('trocar o modo troca o acento sem remontar a tela', async () => {
  const onMount = jest.fn();
  function Accent() {
    const { tokens, setMode } = useTheme();
    useEffect(onMount, []);
    const { accent, accentSoft, accentInk } = tokens.color;
    return (
      <Text onPress={() => setMode('business')}>{`${accent} ${accentSoft} ${accentInk}`}</Text>
    );
  }
  await render(<Accent />, { wrapper: ThemeProvider });
  await fireEvent.press(screen.getByText('#B83A63 #FCE4EC #7A1F3F'));
  expect(screen.getByText('#1F6F68 #DDF1EE #0E3F3A')).toBeOnTheScreen();
  expect(onMount).toHaveBeenCalledTimes(1);
});

it('trocar o modo troca a fonte dos títulos de seção sem remontar a tela', async () => {
  const onMount = jest.fn();
  function Title() {
    const { tokens, setMode } = useTheme();
    useEffect(onMount, []);
    return (
      <Text style={tokens.type.section} onPress={() => setMode('business')}>
        Seção
      </Text>
    );
  }
  await render(<Title />, { wrapper: ThemeProvider });
  const tabular = { fontVariant: ['tabular-nums' as const] };
  expect(screen.getByText('Seção')).toHaveStyle({ fontFamily: 'Nunito_700Bold', ...tabular });
  await fireEvent.press(screen.getByText('Seção'));
  expect(screen.getByText('Seção')).toHaveStyle({ fontFamily: 'Inter_600SemiBold', ...tabular });
  expect(onMount).toHaveBeenCalledTimes(1);
});

it('trocar o modo troca o raio de cartão sem remontar a tela', async () => {
  const onMount = jest.fn();
  function Card() {
    const { tokens, setMode } = useTheme();
    useEffect(onMount, []);
    return <Text onPress={() => setMode('business')}>{`raio ${tokens.radius.card}`}</Text>;
  }
  await render(<Card />, { wrapper: ThemeProvider });
  await fireEvent.press(screen.getByText('raio 20'));
  expect(screen.getByText('raio 16')).toBeOnTheScreen();
  expect(onMount).toHaveBeenCalledTimes(1);
});

it('aceita o modo inicial', async () => {
  await render(
    <ThemeProvider initialMode="business">
      <Probe />
    </ThemeProvider>,
  );
  expect(screen.getByText('modo business, tokens de empresa')).toBeOnTheScreen();
});

it('tem um conjunto de tokens para cada modo', () => {
  expect(Object.keys(themes).sort()).toEqual(['business', 'personal']);
  expect(themes.personal).not.toBe(themes.business);
});

it('falha com mensagem clara fora do provider', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(render(<Probe />)).rejects.toThrow('useTheme precisa de um ThemeProvider');
});
