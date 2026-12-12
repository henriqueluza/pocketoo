import { useRouter } from 'expo-router';
import { PerguntaScreen, PROBLEMAS } from '@/features/onboarding';

export default function Problemas() {
  const router = useRouter();
  return (
    <PerguntaScreen
      pergunta={PROBLEMAS}
      chave="problemas"
      onBack={() => router.back()}
      onNext={() => router.push('/onboarding/habits')}
    />
  );
}
