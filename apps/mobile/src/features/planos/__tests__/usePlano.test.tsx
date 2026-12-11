import { renderHook, waitFor } from '@testing-library/react-native';
import { usePlano } from '..';
import { carregarFlags, observarPlano } from '../storage/planoFirebase';

jest.mock('../storage/planoFirebase', () => ({
  observarPlano: jest.fn(),
  carregarFlags: jest.fn(),
}));

it('começa em free com as flags padrão e segue o documento e o Remote Config', async () => {
  let avisar: (plano: 'free' | 'founder') => void = () => {};
  jest.mocked(observarPlano).mockImplementation((aoMudar) => {
    avisar = aoMudar;
    return jest.fn();
  });
  jest.mocked(carregarFlags).mockResolvedValue({ planos_ativos: true });

  const { result } = await renderHook(() => usePlano());
  expect(result.current.plano).toBe('free');

  avisar('founder');
  await waitFor(() =>
    expect(result.current).toEqual({ plano: 'founder', flags: { planos_ativos: true } }),
  );
});
