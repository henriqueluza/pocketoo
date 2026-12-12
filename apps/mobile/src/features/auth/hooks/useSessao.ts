import { useEffect, useState } from 'react';
import type { Sessao } from '../model/credenciais';
import { observarSessao } from '../storage/sessaoFirebase';

// `undefined` enquanto o Firebase e o secure-store respondem; `null` sem sessão.
export function useSessao(): Sessao | null | undefined {
  const [sessao, setSessao] = useState<Sessao | null | undefined>(undefined);
  useEffect(() => observarSessao(setSessao), []);
  return sessao;
}
