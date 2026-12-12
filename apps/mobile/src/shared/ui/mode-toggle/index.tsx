import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpotlightTarget } from '@/shared/ui/spotlight';
import { useTheme, type ThemeMode } from '@/shared/ui/theme';

const MODES: readonly ThemeMode[] = ['personal', 'business'];

/**
 * Toggle Pessoal/Empresa (`.tg` de `docs/design/kit.css`): lê e troca o modo do tema. Cada
 * segmento é tocável nos 48 do trilho; a face pintada tem 40.
 */
export function ModeToggle() {
  const { t } = useTranslation();
  const { mode, setMode, tokens } = useTheme();
  const { color, height, radius, type } = tokens;

  return (
    <SpotlightTarget id="espacos">
      <View
        role="tablist"
        aria-label={t('mode.label')}
        style={[
          styles.track,
          { minHeight: height.toggle, borderRadius: radius.full, backgroundColor: color.surface },
        ]}
      >
        {MODES.map((option) => {
          const selected = option === mode;
          const label = t(`mode.${option}`);
          return (
            <Pressable
              key={option}
              role="tab"
              aria-selected={selected}
              aria-label={label}
              onPress={() => setMode(option)}
              style={({ pressed }) => [
                styles.segment,
                { minHeight: height.toggle },
                pressed && styles.pressed,
              ]}
            >
              <View
                style={[
                  styles.face,
                  { minHeight: height.toggleSegment, borderRadius: radius.full },
                  selected && { backgroundColor: color.accent },
                ]}
              >
                <Text
                  style={[type.body, styles.text, { color: selected ? color.bg : color.muted }]}
                >
                  {label}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </SpotlightTarget>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', paddingHorizontal: 4 },
  segment: { flex: 1, justifyContent: 'center' },
  face: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  text: { textAlign: 'center' },
  pressed: { transform: [{ scale: 0.97 }] },
});
