import { beforeEach, describe, expect, it, vi } from 'vitest'
import { scrollToElement } from './scrollToElement'

describe('scrollToElement', () => {
  beforeEach(() => {
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      callback(0)
      return 0
    })
  })

  it('calls scrollIntoView on the element', () => {
    const element = document.createElement('div')
    vi.spyOn(element, 'scrollIntoView')

    scrollToElement(element)

    expect(element.scrollIntoView).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'nearest',
    })
  })

  it('does nothing for null element', () => {
    expect(() => scrollToElement(null)).not.toThrow()
  })
})
