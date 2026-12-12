import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { authenticate } from '../device/localAuth';
import { shouldLockOnReturn } from '../model/lock';

export type LockStatus = 'locked' | 'noDeviceLock' | 'unlocked';

/** Começa bloqueado, pede a digital na hora e bloqueia de novo após 1 minuto em segundo plano. */
export function useAppLock(promptMessage: string) {
  const [status, setStatus] = useState<LockStatus>('locked');
  // Coberto fora de primeiro plano, para a miniatura de apps recentes não mostrar valores.
  const [covered, setCovered] = useState(AppState.currentState !== 'active');
  const backgroundSince = useRef<number | null>(null);

  const unlock = useCallback(
    () =>
      authenticate(promptMessage).then((outcome) => {
        if (outcome !== 'failed') setStatus(outcome);
      }),
    [promptMessage],
  );

  const proceed = useCallback(() => {
    setStatus((current) => (current === 'noDeviceLock' ? 'unlocked' : current));
  }, []);

  useEffect(() => {
    const subscriptions = [
      AppState.addEventListener('change', (state) => {
        setCovered(state !== 'active');
        if (state === 'background') backgroundSince.current ??= Date.now();
        if (state !== 'active') return;
        if (shouldLockOnReturn(backgroundSince.current, Date.now())) setStatus('locked');
        backgroundSince.current = null;
      }),
      // Android: a tela de apps recentes tira a janela de foco antes de mudar o estado.
      AppState.addEventListener('blur', () => setCovered(true)),
      AppState.addEventListener('focus', () => setCovered(false)),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);

  useEffect(() => {
    if (status === 'locked') void unlock();
  }, [status, unlock]);

  return { status, covered, unlock, proceed };
}
