export type ColorScheme = 'light' | 'dark'
export type ColorSchemePreference = ColorScheme | 'system'

type MatchMedia = (query: string) => { matches: boolean } | undefined

function isColorScheme(value: string | null): value is ColorScheme {
  return value === 'light' || value === 'dark'
}

export function readSystemColorScheme(matchMedia?: MatchMedia): ColorScheme {
  const query = matchMedia ?? (typeof window === 'undefined' ? undefined : window.matchMedia?.bind(window))
  const prefersDark = query?.('(prefers-color-scheme: dark)')?.matches ?? false
  return prefersDark ? 'dark' : 'light'
}

export function readStoredColorScheme(storage: Storage | null, storageKey: string): ColorScheme | null {
  if (!storage) return null
  try {
    const value = storage.getItem(storageKey)
    return isColorScheme(value) ? value : null
  } catch {
    return null
  }
}

export function persistColorSchemePreference(
  storage: Storage | null,
  storageKey: string,
  preference: ColorSchemePreference,
): void {
  if (!storage) return
  try {
    if (preference === 'system') {
      storage.removeItem(storageKey)
      return
    }
    storage.setItem(storageKey, preference)
  } catch {
    // ignore quota and private-mode failures
  }
}

export function resolveEffectiveColorScheme(
  storage: Storage | null,
  storageKey: string,
  systemScheme: ColorScheme,
): ColorScheme {
  return readStoredColorScheme(storage, storageKey) ?? systemScheme
}

type ThemeDocument = {
  documentElement: {
    classList: { add: (token: string) => void; remove: (token: string) => void; toggle: (token: string, force?: boolean) => void }
    dataset: { theme?: string }
  }
  querySelector: (selector: string) => { content?: string } | null
}

export function applyColorSchemeToDocument(
  documentRef: Document | ThemeDocument,
  scheme: ColorScheme,
  themeColor?: string,
): void {
  const root = documentRef.documentElement
  root.classList.add('disable-transitions')
  root.classList.toggle('dark', scheme === 'dark')
  root.dataset.theme = scheme
  if (themeColor) {
    const meta = documentRef.querySelector('meta[name="theme-color"]')
    if (meta && 'content' in meta) {
      meta.content = themeColor
    }
  }
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.classList.remove('disable-transitions')
    })
  })
}
