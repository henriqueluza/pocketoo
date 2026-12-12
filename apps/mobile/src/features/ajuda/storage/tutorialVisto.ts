import { getItemAsync, setItemAsync } from 'expo-secure-store';

const CHAVE = 'tutorial_visto';

export async function tutorialFoiVisto(): Promise<boolean> {
  try {
    return (await getItemAsync(CHAVE)) === '1';
  } catch {
    return false;
  }
}

export async function marcarTutorialVisto(): Promise<void> {
  try {
    await setItemAsync(CHAVE, '1');
  } catch {
    // Sem armazenamento: o tutorial pode reaparecer, o que não atrapalha.
  }
}
