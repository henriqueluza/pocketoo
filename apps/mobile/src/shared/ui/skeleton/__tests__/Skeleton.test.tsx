import { AccessibilityInfo, Animated, Text } from 'react-native';
import { act, render, screen } from '@testing-library/react-native';
import { LoadingState, Skeleton } from '..';
import { ThemeProvider, themes, type ThemeMode } from '@/shared/ui/theme';

describe.each<ThemeMode>(['personal', 'business'])('Skeleton no modo %s', (mode) => {
  const { color, radius } = themes[mode];
  afterEach(() => jest.restoreAllMocks());

  const show = async (reduce: boolean) => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(reduce);
    const handles: { start: jest.Mock; stop: jest.Mock }[] = [];
    const loop = jest.spyOn(Animated, 'loop').mockImplementation(() => {
      const handle = { start: jest.fn(), stop: jest.fn() };
      handles.push(handle);
      return { ...handle, reset: jest.fn() };
    });
    await render(
      <ThemeProvider initialMode={mode}>
        <LoadingState label="Carregando">
          <Skeleton height={40} width={120} />
          <Skeleton height={8} radius={999} />
        </LoadingState>
      </ThemeProvider>,
    );
    await act(async () => {});
    return { loop, handles };
  };

  it('pinta o bloco com a cor de superfície e o raio do kit', async () => {
    await show(false);
    const [first, second] = screen.getAllByTestId('skeleton', { includeHiddenElements: true });
    expect(first).toHaveStyle({ backgroundColor: color.surface, borderRadius: radius.tile });
    expect(second).toHaveStyle({ borderRadius: 999 });
  });

  it('anuncia um só estado ocupado, com rótulo e papel', async () => {
    await show(false);
    const state = screen.getByRole('progressbar', { name: 'Carregando' });
    expect(state).toBeBusy();
    expect(screen.queryAllByTestId('skeleton')).toHaveLength(0);
  });

  it('pulsa quando o movimento está liberado', async () => {
    const { handles } = await show(false);
    const last = handles[handles.length - 1];
    expect(last?.start).toHaveBeenCalled();
    expect(last?.stop).not.toHaveBeenCalled();
  });

  it('com "reduzir movimento", fica parado', async () => {
    const { handles } = await show(true);
    // O primeiro render ainda não conhece a preferência; ao conhecê-la, o loop é parado.
    expect(handles.every((handle) => handle.stop.mock.calls.length > 0)).toBe(true);
    expect(screen.getAllByTestId('skeleton', { includeHiddenElements: true })[0]).toHaveStyle({
      opacity: 1,
    });
  });
});

it('LoadingState desenha os filhos', async () => {
  await render(
    <ThemeProvider initialMode="personal">
      <LoadingState label="Carregando">
        <Text>filho</Text>
      </LoadingState>
    </ThemeProvider>,
  );
  expect(screen.getByText('filho', { includeHiddenElements: true })).toBeTruthy();
});
