import { useRouter } from 'expo-router';
import { HABITOS, PerguntaScreen } from '@/features/onboarding';

export default function Habitos() {
  const router = useRouter();
  return (
    <PerguntaScreen
      pergunta={HABITOS}
      chave="habitos"
      onBack={() => router.back()}
      onNext={() => router.push('/onboarding/goals')}
    />
  );
}
