import { router } from 'expo-router';
import { useEffect } from 'react';
import { useTutorial } from '@/features/ajuda';

// Depois do quiz: abre o tutorial sobre a Início, só na primeira vez.
export default function TutorialRoute() {
  const { iniciar } = useTutorial();
  useEffect(() => {
    void iniciar({ soUmaVez: true }).finally(() => router.replace('/'));
  }, [iniciar]);
  return null;
}
