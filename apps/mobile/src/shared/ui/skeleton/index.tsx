import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View, type DimensionValue } from 'react-native';
import { useTheme } from '@/shared/ui/theme';

function useReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    let alive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => alive && setReduce(on));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export interface SkeletonProps {
  readonly width?: DimensionValue;
  readonly height: number;
  /** Padrão: `tile` (12), o raio do `.sk` de `docs/design/kit.css`. */
  readonly radius?: number;
}

/** Bloco de esqueleto (`.sk`). Use só dentro de `LoadingState`, que o esconde do leitor de tela. Pulsa devagar; com "reduzir movimento" fica parado. */
export function Skeleton({ width = '100%', height, radius }: SkeletonProps) {
  const { color, radius: radii } = useTheme().tokens;
  const reduceMotion = useReduceMotion();
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, opacity]);

  return (
    <Animated.View
      testID="skeleton"
      style={{
        width,
        height,
        opacity,
        borderRadius: radius ?? radii.tile,
        backgroundColor: color.surface,
      }}
    />
  );
}

export interface LoadingStateProps {
  /** Texto já traduzido ("Carregando"), lido pelo leitor de tela no lugar dos blocos. */
  readonly label: string;
  /** Os blocos `Skeleton` com o formato da tela que vai aparecer. */
  readonly children: ReactNode;
}

/** Tela carregando: um só anúncio ocupado; os blocos são decorativos. */
export function LoadingState({ label, children }: LoadingStateProps) {
  return (
    <View
      testID="loading-state"
      accessible
      role="progressbar"
      aria-label={label}
      aria-busy
      style={styles.stack}
    >
      <View importantForAccessibility="no-hide-descendants" aria-hidden style={styles.stack}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ stack: { gap: 20 } });
