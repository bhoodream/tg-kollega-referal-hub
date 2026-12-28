import useEmblaCarousel from 'embla-carousel-react'
import React, { useEffect, useMemo, useRef } from 'react'
import { chunkListItems } from '../../lib/chunkListItems'
import { triggerHaptic } from '../../lib/telegramChrome'

type AppSwipeCarouselProps<T> = {
  items: T[]
  page: number
  pageSize: number
  isLoading?: boolean
  onPageChange: (page: number) => void
  renderPage: (pageItems: T[], pageIndex: number) => React.ReactNode
  emptyContent: React.ReactNode
  loadingContent: React.ReactNode
}

export const AppSwipeCarousel = <T,>({
  items,
  page,
  pageSize,
  isLoading = false,
  onPageChange,
  renderPage,
  emptyContent,
  loadingContent,
}: AppSwipeCarouselProps<T>) => {
  const pages = useMemo(() => chunkListItems(items, pageSize), [items, pageSize])
  const totalPages = pages.length
  const previousPageRef = useRef(page)

  const [emblaRef, emblaApi] = useEmblaCarousel({
    axis: 'x',
    containScroll: 'trimSnaps',
    duration: 22,
    watchDrag: !isLoading && totalPages > 1,
    skipSnaps: false,
  })

  useEffect(() => {
    if (page !== previousPageRef.current) {
      triggerHaptic('light')
      previousPageRef.current = page
    }
  }, [page])

  useEffect(() => {
    if (!emblaApi) {
      return
    }

    const targetIndex = page - 1
    if (emblaApi.selectedScrollSnap() !== targetIndex) {
      emblaApi.scrollTo(targetIndex)
    }
  }, [emblaApi, page])

  useEffect(() => {
    if (!emblaApi) {
      return
    }

    emblaApi.reInit({ watchDrag: !isLoading && totalPages > 1 })
  }, [emblaApi, isLoading, totalPages])

  useEffect(() => {
    if (!emblaApi) {
      return
    }

    const onSelect = () => {
      const nextPage = emblaApi.selectedScrollSnap() + 1
      if (nextPage !== page) {
        onPageChange(nextPage)
      }
    }

    emblaApi.on('select', onSelect)

    return () => {
      emblaApi.off('select', onSelect)
    }
  }, [emblaApi, onPageChange, page])

  if (isLoading && items.length === 0) {
    return <div className="app-swipe-pagination">{loadingContent}</div>
  }

  if (items.length === 0) {
    return (
      <div className="app-swipe-pagination">
        <div className="app-swipe-pagination__page">{emptyContent}</div>
      </div>
    )
  }

  if (totalPages <= 1) {
    return (
      <div className="app-swipe-pagination">
        <div className="app-swipe-pagination__page">{renderPage(pages[0] ?? [], 0)}</div>
      </div>
    )
  }

  return (
    <div className="app-swipe-pagination overflow-hidden" ref={emblaRef}>
      <div className="app-swipe-pagination__track touch-pan-y">
        {pages.map((pageItems, index) => (
          <div key={index} className="app-swipe-pagination__slide">
            <div className="app-swipe-pagination__page">{renderPage(pageItems, index)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
