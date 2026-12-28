import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { SKELETON_CLASS, SkeletonBlock } from './SkeletonBlock'

describe('SkeletonBlock', () => {
  it('is a hidden pulse placeholder', () => {
    const { container } = render(<SkeletonBlock className="h-4 w-24" />)
    const block = container.querySelector('[data-skeleton]')

    expect(block?.getAttribute('aria-hidden')).toBe('true')
  })
})
