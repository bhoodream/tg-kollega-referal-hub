import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AppMultilineText } from './AppMultilineText'

describe('AppMultilineText', () => {
  it('preserves line breaks in rendered text', () => {
    render(<AppMultilineText>{'первая\nвторая'}</AppMultilineText>)

    const text = screen.getByText(/первая/)
    expect(text).toHaveClass('whitespace-pre-wrap')
    expect(text.textContent).toBe('первая\nвторая')
  })
})
