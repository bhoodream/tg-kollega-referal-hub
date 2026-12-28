import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MemberIdentityBadges } from './MemberIdentityBadges'

const fullSignals = {
  searchStatus: 'active' as const,
  hasCvFile: true,
  hasFeedback: true,
  hasOpportunities: true,
  hasContribution: true,
  hasStarsDonation: true,
  contributionLabel: 'Внёс взнос: 100 ₽',
  starsDonationLabel: 'Донат: 50 ★',
  inactiveLabel: 'Неактивен',
}

describe('MemberIdentityBadges', () => {
  it('renders all identity badges in list order with icon-only labels', () => {
    const { container } = render(<MemberIdentityBadges variant="list" {...fullSignals} />)

    const labels = [
      'Резюме',
      'Отзывы',
      'Рефы',
      'Внёс взнос: 100 ₽',
      'Донат: 50 ★',
      'В поиске',
      'Неактивен',
    ]
    for (const label of labels) {
      expect(screen.getByLabelText(label)).toBeInTheDocument()
    }

    expect(container.textContent).not.toContain('Резюме')
    expect(container.textContent).not.toContain('Отзывы')
    expect(container.textContent).not.toContain('Рефы')
  })

  it('renders all identity badges in detail order with visible labels', () => {
    render(<MemberIdentityBadges variant="detail" {...fullSignals} />)

    expect(screen.getByText('Резюме')).toBeInTheDocument()
    expect(screen.getByText('Отзывы')).toBeInTheDocument()
    expect(screen.getByText('Рефы')).toBeInTheDocument()
    expect(screen.getByText('Внёс взнос: 100 ₽')).toBeInTheDocument()
    expect(screen.getByText('Донат: 50 ★')).toBeInTheDocument()
    expect(screen.getByText('В поиске')).toBeInTheDocument()
    expect(screen.getByText('Неактивен')).toBeInTheDocument()
  })

  it('renders nothing when no identity signals are present', () => {
    const { container } = render(
      <MemberIdentityBadges
        variant="list"
        searchStatus="hired"
        hasCvFile={false}
        hasFeedback={false}
        hasOpportunities={false}
        hasContribution={false}
        hasStarsDonation={false}
        inactiveLabel={null}
      />,
    )

    expect(container).toBeEmptyDOMElement()
  })
})
