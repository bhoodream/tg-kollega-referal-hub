import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AppSectionPageControls } from './AppSectionPageControls'

describe('AppSectionPageControls', () => {
  it('is hidden for a single page', () => {
    const { container } = render(
      <AppSectionPageControls page={1} pageSize={3} total={2} onPageChange={vi.fn()} />,
    )

    expect(container).toBeEmptyDOMElement()
  })

  it('disables previous on the first page', () => {
    render(<AppSectionPageControls page={1} pageSize={3} total={9} onPageChange={vi.fn()} />)

    expect(screen.getByLabelText('Предыдущая страница')).toBeDisabled()
    expect(screen.getByText('1/3')).toBeInTheDocument()
  })

  it('calls onPageChange for next page', () => {
    const onPageChange = vi.fn()
    render(<AppSectionPageControls page={1} pageSize={3} total={9} onPageChange={onPageChange} />)

    fireEvent.click(screen.getByLabelText('Следующая страница'))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })
})
