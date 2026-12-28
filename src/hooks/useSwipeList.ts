import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_PAGE_SIZE } from '../lib/listPagination'

type UseSwipeListOptions<T> = {
  fetchList: () => Promise<{ items: T[]; total: number }>
  pageSize?: number
  enabled?: boolean
  reloadKey?: number
}

type UseSwipeListResult<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  isLoading: boolean
  setPage: (page: number) => void
  reload: () => Promise<void>
}

export const useSwipeList = <T,>({
  fetchList,
  pageSize = DEFAULT_PAGE_SIZE,
  enabled = true,
  reloadKey = 0,
}: UseSwipeListOptions<T>): UseSwipeListResult<T> => {
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<T[]>([])
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)

  const reload = useCallback(async () => {
    if (!enabled) {
      setItems([])
      setTotal(0)
      setPage(1)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    try {
      const result = await fetchList()
      setItems(result.items)
      setTotal(result.total)
      setPage(1)
    } finally {
      setIsLoading(false)
    }
  }, [enabled, fetchList])

  useEffect(() => {
    void reload()
  }, [reload, reloadKey])

  const handleSetPage = useCallback(
    (nextPage: number) => {
      const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
      setPage(Math.min(Math.max(1, nextPage), totalPages))
    },
    [items.length, pageSize],
  )

  return {
    items,
    page,
    pageSize,
    total,
    isLoading,
    setPage: handleSetPage,
    reload,
  }
}
