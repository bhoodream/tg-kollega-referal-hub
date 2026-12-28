import { describe, expect, it } from 'vitest'
import { ensureInitDataSignatureParam } from './initDataSignatureParam'

describe('initDataSignatureParam', () => {
  it('restores signature param placeholder before hash', () => {
    const initData = 'user=%7B%22id%22%3A1%7D&auth_date=1&hash=abc'

    expect(ensureInitDataSignatureParam(initData)).toBe(
      'user=%7B%22id%22%3A1%7D&auth_date=1&signature=&hash=abc',
    )
  })
})
