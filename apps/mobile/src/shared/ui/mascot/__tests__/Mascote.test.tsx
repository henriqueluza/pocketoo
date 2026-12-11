import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react-native';
import { Mascote, type MascotName } from '..';
import { IMAGES } from '../imagens.generated';
import { ThemeProvider, type ThemeMode } from '@/shared/ui/theme';

const hidden = { includeHiddenElements: true };
const sources = readdirSync(join(__dirname, '../../../../../../../docs/design/mascotes'));

it('o registro gerado tem todos os mascotes do design', () => {
  expect(Object.keys(IMAGES).sort()).toEqual(sources.map((file) => file.slice(0, -4)).sort());
});

describe.each<ThemeMode>(['personal', 'business'])('Mascote no modo %s', (mode) => {
  const show = (name: MascotName, size: 40 | 44 | 56 | 96) =>
    render(
      <ThemeProvider initialMode={mode}>
        <Mascote name={name} size={size} />
      </ThemeProvider>,
    );

  it.each([
    [40, 12],
    [44, 14],
    [56, 16],
    [96, 24],
  ] as const)('tem lado %i, raio %i e a imagem do tamanho', async (size, borderRadius) => {
    await show('mercado', size);
    const image = screen.getByTestId('mascote', hidden);
    expect(image).toHaveStyle({ width: size, height: size, borderRadius });
    expect(image.props.source).toBe(IMAGES.mercado[size]);
  });

  it('é decorativo para o leitor de tela', async () => {
    await show('carteira', 56);
    expect(screen.queryByTestId('mascote')).toBeNull();
    expect(screen.getByTestId('mascote', hidden).props.accessible).toBe(false);
  });
});
