import { useEffect, useState } from 'react';
import { observarConta, SEM_CONTA, type Conta } from '../storage/contaFirebase';

export function useConta(): Conta {
  const [conta, setConta] = useState<Conta>(SEM_CONTA);
  useEffect(() => observarConta(setConta), []);
  return conta;
}
