import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { StatusBadge } from './StatusBadge'

describe('StatusBadge', () => {
  it('renders icon-only variant with label in aria-label only', () => {
    render(<StatusBadge kind="request" status="rejected" variant="icon" />)

    const badge = screen.getByLabelText('Отклонена')
    expect(badge).toBeInTheDocument()
    expect(badge.textContent).not.toContain('Отклонена')
  })

  it('renders full variant with visible label text', () => {
    render(<StatusBadge kind="request" status="rejected" variant="full" />)

    expect(screen.getByText('Отклонена')).toBeInTheDocument()
  })
})
