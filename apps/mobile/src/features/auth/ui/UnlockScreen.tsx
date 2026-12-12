import { Fingerprint } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, TextLink } from '@/shared/ui/button';
import { Mascote } from '@/shared/ui/mascot';
import { Note } from '@/shared/ui/note';
import { useTheme } from '@/shared/ui/theme';

export interface UnlockScreenProps {
  readonly noDeviceLock: boolean;
  readonly onUnlock: () => void;
  readonly onProceed: () => void;
}

/** Tela 11: pede a digital ou o PIN do sistema; sem bloqueio no celular, avisa e deixa seguir. */
export function UnlockScreen({ noDeviceLock, onUnlock, onProceed }: UnlockScreenProps) {
  const { t } = useTranslation('auth');
  const { color, space, type } = useTheme().tokens;
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.screen,
        { backgroundColor: color.bg, padding: space.screenMargin, paddingBottom: bottom + 16 },
      ]}
    >
      <View style={styles.center}>
        <Mascote name="carteira" size={96} />
        <Text role="heading" style={[type.question, styles.text, { color: color.text }]}>
          {t('unlock.title')}
        </Text>
        {noDeviceLock ? (
          <>
            <Note tone="warn">{t('unlock.noDeviceLock')}</Note>
            <Button label={t('unlock.proceed')} onPress={onProceed} />
          </>
        ) : (
          <>
            <Text style={[type.support, styles.text, { color: color.muted }]}>
              {t('unlock.message')}
            </Text>
            <Pressable
              role="button"
              aria-label={t('unlock.fingerprint')}
              onPress={onUnlock}
              style={({ pressed }) => [
                styles.fingerprint,
                { backgroundColor: color.accentSoft },
                pressed && styles.pressed,
              ]}
            >
              <Fingerprint size={36} color={color.accentInk} />
            </Pressable>
          </>
        )}
      </View>
      {!noDeviceLock && (
        <View style={styles.footer}>
          <TextLink label={t('unlock.usePin')} onPress={onUnlock} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  text: { textAlign: 'center' },
  fingerprint: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 44,
  },
  pressed: { opacity: 0.85 },
  footer: { alignItems: 'center' },
});
