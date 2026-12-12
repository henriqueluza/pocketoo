import { useEffect } from 'react';
import { useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { useSessao } from './useSessao';

// Rotas que abrem sem sessão: boas-vindas (tela 09) e criar conta (tela 10).
const ROTAS_ABERTAS = ['auth/welcome', 'auth/sign-up'];

// Sem sessão, qualquer outra rota leva à tela 09. Devolve se a sessão já foi conferida.
export function useGuardaDeSessao(): boolean {
  const sessao = useSessao();
  const rota = useSegments().join('/');
  const router = useRouter();
  const navegacaoPronta = Boolean(useRootNavigationState()?.key);

  useEffect(() => {
    if (sessao === null && navegacaoPronta && !ROTAS_ABERTAS.includes(rota)) {
      router.replace('/auth/welcome');
    }
  }, [sessao, navegacaoPronta, rota, router]);

  return sessao !== undefined;
}
