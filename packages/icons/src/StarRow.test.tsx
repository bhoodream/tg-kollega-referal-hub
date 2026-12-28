import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { StarRow } from './StarRow'

describe('StarRow', () => {
  it('renders nothing for zero stars', () => {
    const { container } = render(<StarRow stars={0} />)
    expect(container.firstChild).toBeNull()
  })

  it('renders text stars by default', () => {
    const { container } = render(<StarRow stars={3} />)
    expect(container.textContent).toBe('★★★')
    expect(container.querySelectorAll('svg')).toHaveLength(0)
  })

  it('renders icon stars when variant is icon', () => {
    const { container } = render(<StarRow stars={3} variant="icon" />)
    expect(container.querySelectorAll('svg')).toHaveLength(3)
  })
})
