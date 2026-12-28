import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LoadingState } from './StatusPanels'

describe('LoadingState', () => {
  it('renders hub boot skeleton for default tabs', () => {
    const { container } = render(<LoadingState tab="opportunities" />)

    expect(container.querySelector('.app-swipe-pagination__page')).toBeTruthy()
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy()
  })

  it('renders home hub boot skeleton for home tab', () => {
    const { container } = render(<LoadingState tab="home" />)
    const rowClass = 'app-list-row'

    expect(container.querySelector('[aria-label="Загрузка…"]')).toBeTruthy()
    expect(container.getElementsByClassName(rowClass)).toHaveLength(4)
    expect(container.querySelector('.grid.grid-cols-2')).toBeTruthy()
  })

  it('renders members boot skeleton with three trailing badges', () => {
    const { container } = render(<LoadingState tab="members" />)

    expect(container.querySelectorAll('.h-6.w-6.rounded-full').length).toBeGreaterThanOrEqual(3)
  })
})
