import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

export interface SwitchProps {
  /** O que o interruptor liga, já traduzido; é o nome lido pelo leitor de tela. */
  readonly label: string;
  readonly value: boolean;
  readonly onValueChange: (value: boolean) => void;
  readonly disabled?: boolean;
}

// `.sw`: trilho 48 x 28, bolinha 22 com 3 de folga; ligada, ela anda 20.
const TRAVEL = 20;

/** Interruptor (`.sw` de `docs/design/kit.css`). Com "reduzir movimento", a bolinha salta sem deslizar. */
export function Switch({ label, value, onValueChange, disabled = false }: SwitchProps) {
  const { color, radius, touchTarget } = useTheme().tokens;
  const [reduceMotion, setReduceMotion] = useState(false);
  const [x] = useState(() => new Animated.Value(value ? TRAVEL : 0));

  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => alive && setReduceMotion(on));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  useEffect(() => {
    const to = value ? TRAVEL : 0;
    if (reduceMotion) {
      x.setValue(to);
      return;
    }
    Animated.timing(x, { toValue: to, duration: 160, useNativeDriver: true }).start();
  }, [value, reduceMotion, x]);

  return (
    <Pressable
      role="switch"
      aria-label={label}
      aria-checked={value}
      aria-disabled={disabled}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      hitSlop={{ top: 10, bottom: 10, left: 0, right: 0 }}
      style={[styles.hit, { minHeight: touchTarget }]}
    >
      <Animated.View
        testID="switch-track"
        style={[
          styles.track,
          { borderRadius: radius.full, backgroundColor: value ? color.accent : color.control },
          disabled && styles.disabled,
        ]}
      >
        <Animated.View
          testID="switch-thumb"
          style={[styles.thumb, { backgroundColor: color.bg, transform: [{ translateX: x }] }]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hit: { justifyContent: 'center', alignSelf: 'flex-start' },
  track: { width: 48, height: 28, padding: 3, justifyContent: 'center' },
  thumb: { width: 22, height: 22, borderRadius: 999 },
  disabled: { opacity: 0.5 },
});
