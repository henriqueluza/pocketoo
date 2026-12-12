import { useRouter } from 'expo-router';
import { EmpresaScreen } from '@/features/onboarding';

export default function Empresa() {
  const router = useRouter();
  return (
    <EmpresaScreen onBack={() => router.back()} onNext={() => router.push('/onboarding/plan')} />
  );
}
