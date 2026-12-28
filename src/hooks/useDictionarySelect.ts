import { useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { HubConfigContext, useHubPolicies } from '../context/HubConfigContext'
import { useDropdownDismiss } from './useDropdownDismiss'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import { mergeKnownDictionaryItems } from '../lib/mergeKnownDictionaryItems'
import type { DictionaryItem, DictionaryType } from '../lib/types'
import { useDictionaryOptions } from './useDictionaryOptions'
import { getDictionaryCreateToastMessages } from '../lib/toastMessages'
import { toast } from '../components/AppToaster'

const EMPTY_SEED_ITEMS: DictionaryItem[] = []

type UseDictionarySelectParams = {
  type: DictionaryType
  creatable?: boolean
  disabled?: boolean
  seedItems?: DictionaryItem[]
  enableDismiss?: boolean
}

const noopClose = () => {}

export const useDictionarySelect = ({
  type,
  creatable = false,
  disabled = false,
  seedItems = EMPTY_SEED_ITEMS,
  enableDismiss = true,
}: UseDictionarySelectParams) => {
  const hubConfig = useContext(HubConfigContext)
  const policies = useHubPolicies()
  const isDisabled = disabled || (hubConfig?.readonly ?? false)
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLUListElement>(null)
  const listId = useId()
  const { items, isLoading, createItem, isDebouncing } = useDictionaryOptions({ type, search: query })
  const [knownItems, setKnownItems] = useState<Record<string, DictionaryItem>>({})

  useEffect(() => {
    setKnownItems((prev) => mergeKnownDictionaryItems(prev, items))
  }, [items])

  useEffect(() => {
    if (!seedItems.length) {
      return
    }
    setKnownItems((prev) => mergeKnownDictionaryItems(prev, seedItems))
  }, [seedItems])

  const closeDropdown = useCallback(() => {
    setIsOpen(false)
    setQuery('')
  }, [])

  useDropdownDismiss({
    isOpen: enableDismiss && isOpen,
    onClose: enableDismiss ? closeDropdown : noopClose,
    rootRef,
    triggerRef,
    panelRef,
  })

  const openDropdown = useCallback(() => {
    if (!isDisabled) {
      setIsOpen(true)
    }
  }, [isDisabled])

  const handleCreate = useCallback(
    async (onCreated: (item: DictionaryItem) => void, name = query) => {
      if (!creatable || isDisabled) {
        return
      }

      const toasts = getDictionaryCreateToastMessages(type)

      try {
        const item = await createItem(name)
        if (!item) {
          return
        }
        onCreated(item)
        setQuery('')
        setIsOpen(false)
        toast.success(toasts.success)
      } catch (err) {
        toast.error(mapApiErrorMessage(err, toasts.failed))
      }
    },
    [creatable, createItem, isDisabled, query, type],
  )

  return {
    policies,
    type,
    creatable,
    isDisabled,
    query,
    setQuery,
    isOpen,
    setIsOpen,
    openDropdown,
    rootRef,
    triggerRef,
    panelRef,
    listId,
    items,
    knownItems,
    isLoading,
    isDebouncing,
    closeDropdown,
    handleCreate,
  }
}
