import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppHeaderBadge } from './AppHeaderBadge'

describe('AppHeaderBadge', () => {
  it('renders icon variant with larger icon and label in aria-label only', () => {
    render(<AppHeaderBadge label="Просмотр" tone="warning" icon="Eye" variant="icon" />)

    const badge = screen.getByLabelText('Просмотр')
    expect(badge).toBeInTheDocument()
    expect(badge.textContent).not.toContain('Просмотр')
    expect(badge.querySelector('svg')).toHaveClass('!h-4', '!w-4')
  })

  it('renders pill variant with visible label text', () => {
    render(<AppHeaderBadge label="демо" tone="warning" icon="AlertCircle" variant="pill" />)

    expect(screen.getByText('демо')).toBeInTheDocument()
  })

  it('renders list-sized icon variant with compact dimensions', () => {
    render(
      <AppHeaderBadge label="PDF резюме" tone="muted" icon="FileText" variant="icon" size="list" />,
    )

    const badge = screen.getByLabelText('PDF резюме')
    expect(badge).toHaveClass('h-6', 'w-6')
    expect(badge.textContent).not.toContain('PDF резюме')
  })
})
