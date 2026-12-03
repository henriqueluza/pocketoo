import { useEffect, useState } from 'react';
import { FLAGS_PADRAO, PLANO_PADRAO, type Flags, type Plano } from '../model/plano';
import { carregarFlags, observarPlano } from '../storage/planoFirebase';

export function usePlano(): { plano: Plano; flags: Flags } {
  const [plano, setPlano] = useState<Plano>(PLANO_PADRAO);
  const [flags, setFlags] = useState<Flags>(FLAGS_PADRAO);

  useEffect(() => observarPlano(setPlano), []);
  useEffect(() => {
    let montado = true;
    carregarFlags().then((carregadas) => montado && setFlags(carregadas));
    return () => {
      montado = false;
    };
  }, []);

  return { plano, flags };
}
