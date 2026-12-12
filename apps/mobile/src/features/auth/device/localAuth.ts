import * as LocalAuthentication from 'expo-local-authentication';

export type AuthOutcome = 'unlocked' | 'failed' | 'noDeviceLock';

/**
 * Pede a digital ou o PIN do sistema. A biometria fica no aparelho: o app só recebe sim ou não.
 * Qualquer erro mantém o app bloqueado.
 */
export async function authenticate(promptMessage: string): Promise<AuthOutcome> {
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    if (level === LocalAuthentication.SecurityLevel.NONE) return 'noDeviceLock';
    const result = await LocalAuthentication.authenticateAsync({ promptMessage });
    return result.success ? 'unlocked' : 'failed';
  } catch {
    return 'failed';
  }
}
