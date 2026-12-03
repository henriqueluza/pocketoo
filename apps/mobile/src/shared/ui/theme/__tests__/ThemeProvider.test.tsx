import { fireEvent, render, screen } from '@testing-library/react-native';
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
