import { useCallback, useState } from 'react'

export type Theme = 'light' | 'dark'

/** Theme is applied to <html data-theme> (pre-painted by the inline script in
 *  index.html); this hook keeps React state in sync and persists changes. */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(
    () => (document.documentElement.dataset.theme as Theme) || 'light',
  )
  const setTheme = useCallback((t: Theme) => {
    document.documentElement.dataset.theme = t
    localStorage.setItem('gloss-theme', t)
    setThemeState(t)
  }, [])
  const toggle = useCallback(
    () => setTheme(theme === 'dark' ? 'light' : 'dark'),
    [theme, setTheme],
  )
  return { theme, toggle }
}
