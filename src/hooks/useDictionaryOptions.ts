import type { DictionaryType } from '../lib/types'
import { useDictionaryOptionsQuery } from './useDictionaryOptionsQuery'

type UseDictionaryOptionsParams = {
  type: DictionaryType
  search: string
  debounceMs?: number
}

export const useDictionaryOptions = ({
  type,
  search,
  debounceMs = 300,
}: UseDictionaryOptionsParams) => {
  const { items, isLoading, createItem, isDebouncing } = useDictionaryOptionsQuery({
    type,
    search,
    debounceMs,
  })

  return { items, isLoading, createItem, isDebouncing }
}
