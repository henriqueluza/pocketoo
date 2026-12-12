import { useRouter } from 'expo-router';
import { MetasScreen } from '@/features/onboarding';

export default function Metas() {
  const router = useRouter();
  return (
    <MetasScreen onBack={() => router.back()} onNext={() => router.push('/onboarding/company')} />
  );
}
