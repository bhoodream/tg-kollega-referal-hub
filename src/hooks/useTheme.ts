import { useEffect, useState } from 'react'
import { getCurrentTheme, initTheme, subscribeTheme, type Theme } from '../lib/theme'

export function useTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(() =>
    typeof window === 'undefined' ? 'light' : getCurrentTheme(),
  )

  useEffect(() => {
    initTheme()
    setTheme(getCurrentTheme())
    return subscribeTheme(setTheme)
  }, [])

  return theme
}
