import { getAuth } from '@react-native-firebase/auth';
import { doc, getDoc, getFirestore, setDoc } from '@react-native-firebase/firestore';
import { respostasDe, RESPOSTAS_VAZIAS, type Respostas } from '../model/quiz';

const perfil = () => {
  const uid = getAuth().currentUser?.uid;
  return uid ? doc(getFirestore(), 'users', uid) : null;
};

export async function lerRespostas(): Promise<Respostas> {
  const ref = perfil();
  if (!ref) return RESPOSTAS_VAZIAS;
  try {
    return respostasDe((await getDoc(ref)).data());
  } catch {
    return RESPOSTAS_VAZIAS; // Sem dado e sem rede: o quiz começa em branco, não trava.
  }
}

// Sem `await` no servidor: offline a escrita entra na fila do Firestore e a tela segue.
export function gravarRespostas(parcial: Partial<Respostas>): void {
  const ref = perfil();
  if (!ref) return;
  setDoc(ref, { quiz: parcial }, { merge: true }).catch(() => {});
}
