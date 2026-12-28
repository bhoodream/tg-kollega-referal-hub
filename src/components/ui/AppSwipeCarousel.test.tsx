import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AppSwipeCarousel } from './AppSwipeCarousel'

vi.mock('embla-carousel-react', () => ({
  default: vi.fn(() => [vi.fn(), null]),
}))

describe('AppSwipeCarousel', () => {
  it('renders loading content while list is loading', () => {
    render(
      <AppSwipeCarousel
        items={[]}
        page={1}
        pageSize={3}
        isLoading
        onPageChange={vi.fn()}
        loadingContent={<p>Загрузка</p>}
        emptyContent={<p>Пусто</p>}
        renderPage={() => null}
      />,
    )

    expect(screen.getByText('Загрузка')).toBeInTheDocument()
  })

  it('renders one slide per page chunk with real content', () => {
    render(
      <AppSwipeCarousel
        items={[1, 2, 3, 4, 5]}
        page={1}
        pageSize={2}
        onPageChange={vi.fn()}
        loadingContent={<p>Загрузка</p>}
        emptyContent={<p>Пусто</p>}
        renderPage={(pageItems) => <p>{pageItems.join(',')}</p>}
      />,
    )

    expect(screen.getByText('1,2')).toBeInTheDocument()
    expect(screen.getByText('3,4')).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    expect(document.querySelectorAll('.app-swipe-pagination__slide')).toHaveLength(3)
    expect(document.querySelectorAll('.app-swipe-pagination__page')).toHaveLength(3)
  })

  it('renders without carousel when all items fit one page', () => {
    render(
      <AppSwipeCarousel
        items={[1, 2]}
        page={1}
        pageSize={3}
        onPageChange={vi.fn()}
        loadingContent={<p>Загрузка</p>}
        emptyContent={<p>Пусто</p>}
        renderPage={(pageItems) => <p>{pageItems.join(',')}</p>}
      />,
    )

    expect(screen.getByText('1,2')).toBeInTheDocument()
    expect(document.querySelector('.app-swipe-pagination__track')).not.toBeInTheDocument()
  })
})
