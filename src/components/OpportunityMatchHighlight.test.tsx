import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { OpportunityMatchHighlight } from './OpportunityMatchHighlight'

describe('OpportunityMatchHighlight', () => {
  it('renders compact variant with numeric score only', () => {
    render(<OpportunityMatchHighlight matchScore={5} />)

    expect(screen.getByText('5')).toBeInTheDocument()
    expect(screen.queryByText('5 совпадений')).not.toBeInTheDocument()
    expect(screen.getByLabelText('5 совпадений')).toBeInTheDocument()
  })

  it('renders full variant with formatted match count label', () => {
    render(<OpportunityMatchHighlight matchScore={5} variant="full" />)

    expect(screen.getByText('5 совпадений')).toBeInTheDocument()
    expect(screen.getByLabelText('5 совпадений')).toBeInTheDocument()
  })

  it('returns null when match score is zero', () => {
    const { container } = render(<OpportunityMatchHighlight matchScore={0} />)

    expect(container).toBeEmptyDOMElement()
  })
})
