import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'light' | 'dark';
export const themeStorageKey = 'spacium.theme';
const systemQuery = '(prefers-color-scheme: dark)';

export function themePreference(storage: Pick<Storage, 'getItem'> | undefined): Theme | null {
  try {
    const value = storage?.getItem(themeStorageKey);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function themeStorage(): Storage | undefined {
  try { return window.localStorage; } catch { return undefined; }
}

export function saveTheme(storage: Pick<Storage, 'setItem'> | undefined, theme: Theme) {
  try { storage?.setItem(themeStorageKey, theme); } catch { /* Keep the in-page preference when storage is unavailable. */ }
}

type ThemeSettings = {theme: Theme; switchTheme: () => void};
const ThemeContext = createContext<ThemeSettings | null>(null);

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#10131c' : '#f6f5f2');
}

export function ThemeProvider({children}: {children: ReactNode}) {
  // The synchronous document bootstrap sets the initial theme before CSS or React loads.
  const [theme, setTheme] = useState<Theme>(() => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');
  const explicit = useRef(false);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(systemQuery);
    const sync = () => {
      if (explicit.current || themePreference(themeStorage())) return;
      const next = media.matches ? 'dark' : 'light';
      applyTheme(next);
      setTheme(next);
    };
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  const switchTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    explicit.current = true;
    saveTheme(themeStorage(), next);
    applyTheme(next);
    setTheme(next);
  };
  return <ThemeContext.Provider value={{theme,switchTheme}}>{children}</ThemeContext.Provider>;
}

export function useTheme() { return useContext(ThemeContext)?.theme ?? 'light'; }

export function ThemeToggle({compact = false}: {compact?: boolean}) {
  const settings = useContext(ThemeContext);
  if (!settings) return null;
  const {theme,switchTheme} = settings;
  const label = theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
  return <button type="button" className={'theme-toggle'+(compact?' theme-toggle-compact':'')}
    title={label} aria-label={label} onClick={switchTheme}>
    {theme === 'light' ? <Sun size={17} aria-hidden="true"/> : <Moon size={17} aria-hidden="true"/>}
    <span>{theme === 'light' ? 'Light' : 'Dark'}</span>
  </button>;
}
