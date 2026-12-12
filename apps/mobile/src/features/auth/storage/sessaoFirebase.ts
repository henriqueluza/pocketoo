import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from '@react-native-firebase/auth';
import { clearPersistence, getFirestore, terminate } from '@react-native-firebase/firestore';
import { deleteItemAsync, getItemAsync, setItemAsync } from 'expo-secure-store';
import {
  falhaDe,
  sessaoDe,
  validarCadastro,
  validarEntrada,
  type Cadastro,
  type Entrada,
  type Sessao,
} from '../model/credenciais';

// A sessão do app fica no Keystore pelo expo-secure-store; sem ela o app volta à tela 09,
// mesmo que o Firebase ainda lembre a conta. Nunca guarda senha nem token.
const CHAVE_SESSAO = 'pocketoo.sessao';

const ouvintes = new Set<() => void>();
const avisarMudanca = () => ouvintes.forEach((ouvinte) => ouvinte());

async function guardarSessao(sessao: Sessao): Promise<void> {
  await setItemAsync(CHAVE_SESSAO, JSON.stringify(sessao));
  avisarMudanca();
}

export async function entrarComEmail(dados: Entrada): Promise<void> {
  try {
    const { email, senha } = validarEntrada(dados);
    const { user } = await signInWithEmailAndPassword(getAuth(), email, senha);
    await guardarSessao({ uid: user.uid, provedor: 'email' });
  } catch (erro) {
    throw falhaDe(erro);
  }
}

export async function criarContaComEmail(dados: Cadastro): Promise<void> {
  try {
    const { nome, email, senha } = validarCadastro(dados);
    const { user } = await createUserWithEmailAndPassword(getAuth(), email, senha);
    // A conta já existe: a sessão vem antes do nome para uma falha aqui não deixá-la sem entrar.
    await guardarSessao({ uid: user.uid, provedor: 'email' });
    await updateProfile(user, { displayName: nome });
  } catch (erro) {
    throw falhaDe(erro);
  }
}

// Sair apaga a sessão e o cache local do Firestore, mesmo se o Firebase falhar ao sair.
export async function sair(): Promise<void> {
  try {
    await signOut(getAuth());
  } finally {
    await deleteItemAsync(CHAVE_SESSAO);
    avisarMudanca();
    const banco = getFirestore();
    await terminate(banco); // `clearPersistence` só roda com a instância parada.
    await clearPersistence(banco);
  }
}

// Avisa `null` sem conta no Firebase ou sem a sessão guardada para a mesma conta.
export function observarSessao(aoMudar: (sessao: Sessao | null) => void): () => void {
  let uidAtual: string | null = null;
  let leitura = 0;
  const conferir = async () => {
    const minhaLeitura = ++leitura;
    const uid = uidAtual;
    // Keystore ilegível (ex.: bloqueio do aparelho trocado) vale como sem sessão: entra de novo.
    const guardada = uid ? await getItemAsync(CHAVE_SESSAO).catch(() => null) : null;
    const sessao = uid ? sessaoDe(guardada, uid) : null;
    if (minhaLeitura === leitura) aoMudar(sessao); // Só a leitura mais recente vale.
  };
  const pararAuth = onAuthStateChanged(getAuth(), (usuario) => {
    uidAtual = usuario?.uid ?? null;
    void conferir();
  });
  ouvintes.add(conferir);
  return () => {
    ouvintes.delete(conferir);
    pararAuth();
  };
}
