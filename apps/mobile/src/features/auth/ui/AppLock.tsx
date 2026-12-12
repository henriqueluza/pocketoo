import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/shared/ui/theme';
import { useAppLock } from '../hooks/useAppLock';
import { UnlockScreen } from './UnlockScreen';

/**
 * Cobre as rotas enquanto o app está bloqueado ou fora de primeiro plano. As rotas seguem montadas
 * (a navegação volta onde estava), mas escondidas do leitor de tela.
 */
export function AppLock({ children }: { readonly children: ReactNode }) {
  const { t } = useTranslation('auth');
  const { color } = useTheme().tokens;
  const { status, covered, unlock, proceed } = useAppLock(t('unlock.prompt'));
  const hidden = covered || status !== 'unlocked';
  return (
    <View style={styles.fill}>
      <View
        style={styles.fill}
        aria-hidden={hidden}
        importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {status !== 'unlocked' ? (
        <View style={StyleSheet.absoluteFill}>
          <UnlockScreen
            noDeviceLock={status === 'noDeviceLock'}
            onUnlock={() => void unlock()}
            onProceed={proceed}
          />
        </View>
      ) : (
        covered && (
          <View
            testID="privacy-cover"
            style={[StyleSheet.absoluteFill, { backgroundColor: color.bg }]}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
