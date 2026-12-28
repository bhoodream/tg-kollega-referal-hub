import { describe, expect, it, vi } from 'vitest'
import {
  applyColorSchemeToDocument,
  persistColorSchemePreference,
  readStoredColorScheme,
  readSystemColorScheme,
  resolveEffectiveColorScheme,
} from './colorScheme'

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = { ...initial }
  return {
    get length() {
      return Object.keys(data).length
    },
    clear: () => {
      for (const key of Object.keys(data)) delete data[key]
    },
    getItem: (key) => data[key] ?? null,
    key: (index) => Object.keys(data)[index] ?? null,
    removeItem: (key) => {
      delete data[key]
    },
    setItem: (key, value) => {
      data[key] = value
    },
  }
}

describe('colorScheme', () => {
  it('reads the system scheme from matchMedia', () => {
    expect(readSystemColorScheme(() => ({ matches: true }))).toBe('dark')
    expect(readSystemColorScheme(() => ({ matches: false }))).toBe('light')
    expect(readSystemColorScheme()).toBe('light')
  })

  it('stores an explicit scheme and clears storage for system', () => {
    const storage = memoryStorage()
    persistColorSchemePreference(storage, 'theme', 'dark')
    expect(readStoredColorScheme(storage, 'theme')).toBe('dark')
    persistColorSchemePreference(storage, 'theme', 'system')
    expect(readStoredColorScheme(storage, 'theme')).toBeNull()
    expect(readStoredColorScheme(storage, 'missing')).toBeNull()
  })

  it('prefers a stored scheme over the system scheme', () => {
    const storage = memoryStorage({ theme: 'light' })
    expect(resolveEffectiveColorScheme(storage, 'theme', 'dark')).toBe('light')
    expect(resolveEffectiveColorScheme(memoryStorage(), 'theme', 'dark')).toBe('dark')
  })

  it('applies data-theme and disables transitions around the write', () => {
    const classList = {
      add: vi.fn(),
      remove: vi.fn(),
      toggle: vi.fn(),
    }
    const meta = { content: '' }
    const root = { classList, dataset: {} as DOMStringMap }
    const documentLike = {
      documentElement: root,
      querySelector: () => meta,
    }
    const frames: Array<FrameRequestCallback> = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback)
      return frames.length
    })

    applyColorSchemeToDocument(documentLike as unknown as Document, 'dark', '#111')

    expect(classList.add).toHaveBeenCalledWith('disable-transitions')
    expect(classList.toggle).toHaveBeenCalledWith('dark', true)
    expect(root.dataset.theme).toBe('dark')
    expect(meta.content).toBe('#111')
    frames[0]?.(0)
    frames[1]?.(0)
    expect(classList.remove).toHaveBeenCalledWith('disable-transitions')
    vi.unstubAllGlobals()
  })
})
