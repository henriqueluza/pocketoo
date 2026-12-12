import { useRouter, type Href } from 'expo-router';
import { useConta } from '../hooks/useConta';
import { sair } from '../storage/contaFirebase';
import { MaisScreen } from './MaisScreen';

/** Liga a tela à conta, à navegação e à saída. */
export function MaisRoute() {
  const router = useRouter();
  const conta = useConta();
  return (
    <MaisScreen
      conta={conta}
      onAbrir={(rota) => router.push(rota as Href)}
      onSair={() => void sair()}
    />
  );
}
