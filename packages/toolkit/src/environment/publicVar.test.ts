import { describe, expect, it } from 'vitest'
import { resolvePublicVar } from './publicVar'

// CI-built images inline import.meta.env.PUBLIC_* at build time without the
// values, so server-rendered pages must prefer the runtime environment value
// and keep the baked one only as the dev fallback.
describe('resolvePublicVar', () => {
  it('prefers the runtime value over the build-time one', () => {
    expect(resolvePublicVar('runtime-value', 'baked-value')).toBe('runtime-value')
  })

  it('falls back to the build-time value when the runtime one is missing', () => {
    expect(resolvePublicVar(undefined, 'baked-value')).toBe('baked-value')
    expect(resolvePublicVar(undefined, undefined)).toBeUndefined()
  })

  it('treats blank values as missing', () => {
    expect(resolvePublicVar('  ', 'baked-value')).toBe('baked-value')
    expect(resolvePublicVar('runtime-value', '')).toBe('runtime-value')
    expect(resolvePublicVar('', ' ')).toBeUndefined()
  })
})
