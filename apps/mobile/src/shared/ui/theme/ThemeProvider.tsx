import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { themes, type ThemeMode, type ThemeTokens } from './theme';

export interface Theme {
  readonly mode: ThemeMode;
  readonly tokens: ThemeTokens;
  setMode(mode: ThemeMode): void;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider(props: { initialMode?: ThemeMode; children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(props.initialMode ?? 'personal');
  const theme = useMemo<Theme>(() => ({ mode, tokens: themes[mode], setMode }), [mode]);
  return <ThemeContext value={theme}>{props.children}</ThemeContext>;
}

/** Modo ativo, tokens do modo e a troca de modo. */
export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme precisa de um ThemeProvider acima na árvore.');
  return theme;
}
