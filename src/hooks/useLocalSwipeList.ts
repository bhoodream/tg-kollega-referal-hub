import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_PAGE_SIZE } from '../lib/listPagination'

type UseLocalSwipeListOptions<T> = {
  items: T[]
  isLoading?: boolean
  pageSize?: number
  enabled?: boolean
}

type UseLocalSwipeListResult<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  isLoading: boolean
  setPage: (page: number) => void
}

export const useLocalSwipeList = <T,>({
  items,
  isLoading = false,
  pageSize = DEFAULT_PAGE_SIZE,
  enabled = true,
}: UseLocalSwipeListOptions<T>): UseLocalSwipeListResult<T> => {
  const [page, setPage] = useState(1)
  const visibleItems = enabled ? items : []
  const total = visibleItems.length

  useEffect(() => {
    setPage(1)
  }, [items])

  const handleSetPage = useCallback(
    (nextPage: number) => {
      const totalPages = Math.max(1, Math.ceil(visibleItems.length / pageSize))
      setPage(Math.min(Math.max(1, nextPage), totalPages))
    },
    [pageSize, visibleItems.length],
  )

  return {
    items: visibleItems,
    page,
    pageSize,
    total,
    isLoading: enabled ? isLoading : false,
    setPage: handleSetPage,
  }
}
