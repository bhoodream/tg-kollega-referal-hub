import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemberSearchSignalBadge } from './MemberSearchSignalBadge'

describe('MemberSearchSignalBadge', () => {
  it('renders icon-only variant with accessible label', () => {
    render(<MemberSearchSignalBadge status="active" variant="icon" />)

    const badge = screen.getByLabelText('В поиске')
    expect(badge).toBeInTheDocument()
    expect(badge.textContent).not.toContain('В поиске')
  })

  it('renders full variant with visible label text', () => {
    render(<MemberSearchSignalBadge status="hiring" variant="full" />)

    expect(screen.getByText('Нанимаю')).toBeInTheDocument()
  })

  it('renders nothing for neutral hired status', () => {
    const { container } = render(<MemberSearchSignalBadge status="hired" variant="icon" />)

    expect(container).toBeEmptyDOMElement()
  })
})
