import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../lib/apiClient'
import { queryKeys } from '../lib/queryKeys'
import type { DictionaryItem, DictionaryType } from '../lib/types'
import { useDebouncedValue } from './useDebouncedValue'

const EMPTY_ITEMS: DictionaryItem[] = []

export const useDictionaryOptionsQuery = ({
  type,
  search,
  debounceMs = 300,
}: {
  type: DictionaryType
  search: string
  debounceMs?: number
}) => {
  const debouncedSearch = useDebouncedValue(search, debounceMs)

  const query = useQuery({
    queryKey: queryKeys.dictionaries(type, debouncedSearch),
    queryFn: async () => {
      const queryParam = debouncedSearch ? `?search=${encodeURIComponent(debouncedSearch)}` : ''
      const data = await apiFetch<{ items: DictionaryItem[] }>(
        `/api/dictionaries/${type}${queryParam}`,
      )
      return data.items
    },
  })

  const queryClient = useQueryClient()

  const createMutation = useMutation({
    mutationFn: async (name: string) => {
      const trimmed = name.trim()
      if (!trimmed) {
        return null
      }
      const data = await apiFetch<{ item: DictionaryItem }>(`/api/dictionaries/${type}`, {
        method: 'POST',
        body: { name: trimmed },
      })
      return data.item
    },
    onSuccess: async (item) => {
      if (!item) {
        return
      }
      await queryClient.invalidateQueries({
        queryKey: ['dictionaries', type],
      })
    },
  })

  return {
    items: query.data ?? EMPTY_ITEMS,
    isLoading: query.isLoading,
    isDebouncing: search !== debouncedSearch,
    createItem: createMutation.mutateAsync,
  }
}
