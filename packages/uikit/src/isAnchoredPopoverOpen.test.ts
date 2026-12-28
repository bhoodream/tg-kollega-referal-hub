import { afterEach, describe, expect, it } from 'vitest'
import { isAnchoredPopoverOpen } from './isAnchoredPopoverOpen'

describe('isAnchoredPopoverOpen', () => {
  afterEach(() => {
    document.querySelectorAll('[data-anchored-popover]').forEach((node) => node.remove())
  })

  it('is false when no popover is mounted', () => {
    expect(isAnchoredPopoverOpen()).toBe(false)
  })

  it('is true when an anchored popover node is present', () => {
    const node = document.createElement('div')
    node.setAttribute('data-anchored-popover', '')
    document.body.append(node)
    expect(isAnchoredPopoverOpen()).toBe(true)
  })
})
