import { getAuth, onAuthStateChanged, signOut } from '@react-native-firebase/auth';
import {
  collection,
  getFirestore,
  onSnapshot,
  query,
  where,
} from '@react-native-firebase/firestore';

export interface Conta {
  readonly nome: string | null;
  readonly email: string | null;
  readonly temEmpresa: boolean;
}

export const SEM_CONTA: Conta = { nome: null, email: null, temEmpresa: false };

// Acompanha a conta logada e se ela é membro de um workspace do tipo empresa.
export function observarConta(aoMudar: (conta: Conta) => void): () => void {
  let pararEspacos: (() => void) | undefined;
  const pararAuth = onAuthStateChanged(getAuth(), (usuario) => {
    pararEspacos?.();
    pararEspacos = undefined;
    if (!usuario) return aoMudar(SEM_CONTA);
    const base = { nome: usuario.displayName, email: usuario.email };
    aoMudar({ ...base, temEmpresa: false });
    pararEspacos = onSnapshot(
      query(
        collection(getFirestore(), 'workspaces'),
        where('members', 'array-contains', usuario.uid),
        where('kind', '==', 'business'),
      ),
      (snapshot) => aoMudar({ ...base, temEmpresa: !snapshot.empty }),
      () => aoMudar({ ...base, temEmpresa: false }),
    );
  });
  return () => {
    pararEspacos?.();
    pararAuth();
  };
}

export function sair(): Promise<void> {
  return signOut(getAuth());
}
