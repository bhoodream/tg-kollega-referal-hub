import { describe, expect, it } from 'vitest'
import { shouldScrollToTopAfterSwap } from './shouldScrollToTopAfterSwap'

describe('shouldScrollToTopAfterSwap', () => {
  it('scrolls to the top after a push without a hash', () => {
    expect(shouldScrollToTopAfterSwap({ navigationType: 'push', hash: '' })).toBe(true)
    expect(shouldScrollToTopAfterSwap({ navigationType: 'replace', hash: '' })).toBe(true)
  })

  it('leaves a hash target and back-forward scroll alone', () => {
    expect(shouldScrollToTopAfterSwap({ navigationType: 'push', hash: '#section' })).toBe(false)
    expect(shouldScrollToTopAfterSwap({ navigationType: 'traverse', hash: '' })).toBe(false)
  })
})
