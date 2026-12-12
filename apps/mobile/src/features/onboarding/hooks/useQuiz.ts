import { useCallback, useEffect, useState } from 'react';
import { RESPOSTAS_VAZIAS, type Respostas } from '../model/quiz';
import { gravarRespostas, lerRespostas } from '../storage/quizFirebase';

/** Respostas do quiz: carrega as salvas e grava cada passo no perfil ao confirmar. */
export function useQuiz() {
  const [respostas, setRespostas] = useState<Respostas>(RESPOSTAS_VAZIAS);
  const [pronto, setPronto] = useState(false);
  useEffect(() => {
    let montado = true;
    lerRespostas().then((salvas) => {
      if (!montado) return;
      setRespostas(salvas);
      setPronto(true);
    });
    return () => void (montado = false);
  }, []);

  const mudar = useCallback((parcial: Partial<Respostas>) => {
    setRespostas((atuais) => ({ ...atuais, ...parcial }));
  }, []);
  const salvar = useCallback((parcial: Partial<Respostas>) => {
    setRespostas((atuais) => ({ ...atuais, ...parcial }));
    gravarRespostas(parcial);
  }, []);

  return { respostas, pronto, mudar, salvar };
}
