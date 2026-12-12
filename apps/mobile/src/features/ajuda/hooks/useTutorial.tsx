import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { PASSOS } from '../model/passos';
import { marcarTutorialVisto, tutorialFoiVisto } from '../storage/tutorialVisto';

interface Tutorial {
  /** Índice do passo atual, ou `null` com o tutorial fechado. */
  readonly passo: number | null;
  /** Abre no passo 1. Com `soUmaVez`, não abre se já foi visto (primeira vez, depois do quiz). */
  iniciar(opcoes?: { soUmaVez?: boolean }): Promise<boolean>;
  proximo(): void;
  pular(): void;
}

const TutorialContext = createContext<Tutorial | null>(null);

export function TutorialProvider({ children }: { readonly children: ReactNode }) {
  const [passo, setPasso] = useState<number | null>(null);

  const iniciar = useCallback<Tutorial['iniciar']>(async ({ soUmaVez = false } = {}) => {
    if (soUmaVez && (await tutorialFoiVisto())) return false;
    setPasso(0);
    return true;
  }, []);
  const pular = useCallback(() => {
    setPasso(null);
    void marcarTutorialVisto();
  }, []);
  const proximo = useCallback(() => {
    setPasso((atual) => (atual !== null && atual < PASSOS.length - 1 ? atual + 1 : null));
    if (passo === PASSOS.length - 1) void marcarTutorialVisto();
  }, [passo]);

  const valor = useMemo(
    () => ({ passo, iniciar, proximo, pular }),
    [passo, iniciar, proximo, pular],
  );
  return <TutorialContext value={valor}>{children}</TutorialContext>;
}

export function useTutorial(): Tutorial {
  const tutorial = useContext(TutorialContext);
  if (!tutorial) throw new Error('useTutorial precisa de um TutorialProvider acima na árvore.');
  return tutorial;
}
