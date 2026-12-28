import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { FloatingTooltip } from './FloatingTooltip'
import { TOOLTIP_Z_INDEX_FLOATING } from './tooltipStyles'

describe('FloatingTooltip', () => {
  afterEach(() => {
    cleanup()
  })

  it('renders nothing while closed', () => {
    render(
      <FloatingTooltip open={false} reference={document.body}>
        Наведение
      </FloatingTooltip>,
    )

    expect(screen.queryByText('Наведение')).toBeNull()
  })

  it('portals the hint onto the body above the page', () => {
    render(
      <FloatingTooltip open reference={document.body}>
        Наведение
      </FloatingTooltip>,
    )

    const hint = screen.getByText('Наведение')
    expect(hint.parentElement).toBe(document.body)
    expect(hint.style.zIndex).toBe(String(TOOLTIP_Z_INDEX_FLOATING))
  })
})
