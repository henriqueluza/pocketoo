import { getAuth, onAuthStateChanged } from '@react-native-firebase/auth';
import { doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';
import {
  fetchAndActivate,
  getBoolean,
  getRemoteConfig,
} from '@react-native-firebase/remote-config';
import { FLAGS_PADRAO, PLANO_PADRAO, planoDe, type Flags, type Plano } from '../model/plano';

// Acompanha o plano da usuária logada; sem sessão ou com erro de leitura, vale `free`.
export function observarPlano(aoMudar: (plano: Plano) => void): () => void {
  let pararDocumento: (() => void) | undefined;
  const pararAuth = onAuthStateChanged(getAuth(), (usuario) => {
    pararDocumento?.();
    pararDocumento = undefined;
    if (!usuario) return aoMudar(PLANO_PADRAO);
    pararDocumento = onSnapshot(
      doc(getFirestore(), 'entitlements', usuario.uid),
      (snapshot) => aoMudar(planoDe(snapshot.data())),
      () => aoMudar(PLANO_PADRAO),
    );
  });
  return () => {
    pararDocumento?.();
    pararAuth();
  };
}

export async function carregarFlags(): Promise<Flags> {
  const remoteConfig = getRemoteConfig();
  remoteConfig.defaultConfig = { ...FLAGS_PADRAO };
  try {
    await fetchAndActivate(remoteConfig);
  } catch {
    // Sem internet: ficam os últimos valores ativados ou os padrões embutidos.
  }
  const chaves = Object.keys(FLAGS_PADRAO);
  return Object.fromEntries(chaves.map((c) => [c, getBoolean(remoteConfig, c)])) as Flags;
}
