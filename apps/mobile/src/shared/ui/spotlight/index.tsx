import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ComponentRef,
  type ReactNode,
} from 'react';
import { View } from 'react-native';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

type Elemento = ComponentRef<typeof View>;

interface Registry {
  readonly register: (id: string, view: Elemento | null) => void;
  readonly measure: (id: string) => Promise<Rect | null>;
}

const NONE: Registry = { register: () => {}, measure: async () => null };
const SpotlightContext = createContext<Registry>(NONE);

/** Guarda os elementos reais que um guia (tutorial) pode destacar, por id. */
export function SpotlightProvider({ children }: { readonly children: ReactNode }) {
  const views = useRef(new Map<string, Elemento>());
  const registry = useMemo<Registry>(
    () => ({
      register: (id, view) => void (view ? views.current.set(id, view) : views.current.delete(id)),
      measure: (id) =>
        new Promise((resolve) => {
          const view = views.current.get(id);
          if (!view) return resolve(null);
          view.measureInWindow((x: number, y: number, width: number, height: number) =>
            resolve(width > 0 && height > 0 ? { x, y, width, height } : null),
          );
        }),
    }),
    [],
  );
  return <SpotlightContext value={registry}>{children}</SpotlightContext>;
}

/** Marca um elemento como destacável. Sem provider, é só uma View. */
export function SpotlightTarget({
  id,
  children,
}: {
  readonly id: string;
  readonly children: ReactNode;
}) {
  const { register } = useContext(SpotlightContext);
  const ref = useCallback((view: Elemento | null) => register(id, view), [id, register]);
  useEffect(() => () => register(id, null), [id, register]);
  return (
    <View ref={ref} collapsable={false}>
      {children}
    </View>
  );
}

/** Mede, em coordenadas da janela, o elemento registrado com o id. */
export function useSpotlightMeasure(): Registry['measure'] {
  return useContext(SpotlightContext).measure;
}
