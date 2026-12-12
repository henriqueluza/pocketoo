import { getAuth } from '@react-native-firebase/auth';
import { doc, getDoc, setDoc } from '@react-native-firebase/firestore';
import { gravarRespostas, lerRespostas } from '../storage/quizFirebase';
import { RESPOSTAS_VAZIAS } from '../model/quiz';

jest.mock('@react-native-firebase/auth', () => ({ getAuth: jest.fn() }));
jest.mock('@react-native-firebase/firestore', () => ({
  getFirestore: jest.fn(),
  doc: jest.fn((_, ...caminho: string[]) => caminho.join('/')),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
}));

it('sem sessão não lê nem grava', async () => {
  (getAuth as jest.Mock).mockReturnValue({ currentUser: null });
  await expect(lerRespostas()).resolves.toEqual(RESPOSTAS_VAZIAS);
  gravarRespostas({ habito: 'celular' });
  expect(setDoc).not.toHaveBeenCalled();
});

it('grava em users/{uid}.quiz com merge e lê de volta; erro de leitura vira vazio', async () => {
  (getAuth as jest.Mock).mockReturnValue({ currentUser: { uid: 'ana' } });
  (setDoc as jest.Mock).mockResolvedValue(undefined);
  gravarRespostas({ habito: 'celular' });
  expect(doc).toHaveBeenCalledWith(undefined, 'users', 'ana');
  expect(setDoc).toHaveBeenCalledWith(
    'users/ana',
    { quiz: { habito: 'celular' } },
    { merge: true },
  );

  (getDoc as jest.Mock).mockResolvedValueOnce({ data: () => ({ quiz: { habito: 'celular' } }) });
  await expect(lerRespostas()).resolves.toMatchObject({ habito: 'celular' });
  (getDoc as jest.Mock).mockRejectedValueOnce(new Error('offline'));
  await expect(lerRespostas()).resolves.toEqual(RESPOSTAS_VAZIAS);
});
