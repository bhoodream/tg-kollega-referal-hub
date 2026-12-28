import type { DictionaryItem } from './types'

export const mergeKnownDictionaryItems = (
  prev: Record<string, DictionaryItem>,
  items: DictionaryItem[],
): Record<string, DictionaryItem> => {
  if (!items.length) {
    return prev
  }

  let changed = false
  const next = { ...prev }

  for (const item of items) {
    const existing = prev[item.id]
    if (!existing || existing.name !== item.name) {
      next[item.id] = item
      changed = true
    }
  }

  return changed ? next : prev
}
