import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext({ theme: 'dark', setTheme: () => {} });
const KEY = 'ai-attendance-theme';

function initialTheme() {
  if (typeof window === 'undefined') return 'dark';
  const saved = window.localStorage.getItem(KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(initialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem(KEY, theme);
  }, [theme]);

  const setTheme = useCallback(next => setThemeState(next), []);
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

// Same surface as next-themes' useTheme, so the Watermelon switch keeps its original logic.
export const useTheme = () => {
  const { theme, setTheme } = useContext(ThemeContext);
  return { theme, resolvedTheme: theme, setTheme };
};
