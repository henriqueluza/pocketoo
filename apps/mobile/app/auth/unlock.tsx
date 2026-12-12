import { Redirect } from 'expo-router';

// A tela 11 é desenhada pelo `AppLock` do layout raiz, por cima de qualquer rota: o voltar do
// Android não pula o bloqueio e a navegação volta onde estava. Esta rota só leva ao início.
export default function Unlock() {
  return <Redirect href="/" />;
}
