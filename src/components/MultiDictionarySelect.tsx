import React, { forwardRef } from 'react'
import { MultiSelectAutocomplete } from '@revolyutsiya/uikit/MultiSelectAutocomplete'
import { useDictionarySelect } from '../hooks/useDictionarySelect'
import { APP_FIELD_ROOT_ATTR, APP_INPUT_CLASS, fieldInvalidClass } from '../lib/appUiTokens'
import { dictionaryCreateHintForType } from '../lib/policyHintLabels'
import type { DictionaryItem } from '../lib/types'
import { AppPolicyHint } from './ui/AppPolicyHint'

type MultiDictionarySelectProps = {
  type: Parameters<typeof useDictionarySelect>[0]['type']
  label: string
  value: string[]
  onChange: (ids: string[]) => void
  creatable?: boolean
  disabled?: boolean
  seedItems?: DictionaryItem[]
  error?: string
  id?: string
}

const toSelectItems = (
  items: DictionaryItem[],
  knownItems: Record<string, DictionaryItem>,
): { id: string; label: string }[] => {
  const byId = new Map<string, { id: string; label: string }>()
  for (const item of Object.values(knownItems)) {
    byId.set(item.id, { id: item.id, label: item.name })
  }
  for (const item of items) {
    byId.set(item.id, { id: item.id, label: item.name })
  }
  return [...byId.values()]
}

export const MultiDictionarySelect = forwardRef<HTMLInputElement, MultiDictionarySelectProps>(
  function MultiDictionarySelect(
    {
      type,
      label,
      value,
      onChange,
      creatable = false,
      disabled = false,
      seedItems,
      error,
      id,
    },
    ref,
  ) {
    const {
      policies,
      isDisabled,
      setQuery,
      items,
      knownItems,
      isLoading,
      isDebouncing,
      handleCreate,
    } = useDictionarySelect({ type, creatable, disabled, seedItems, enableDismiss: false })

    const hasError = Boolean(error)
    const selectItems = toSelectItems(items, knownItems)
    const placeholder = isLoading || isDebouncing ? 'Загрузка…' : 'Поиск и выбор'

    return (
      <div className="relative space-y-1 text-sm" {...{ [APP_FIELD_ROOT_ATTR]: '' }}>
        <span className="text-ink-muted">{label}</span>
        {creatable ? <AppPolicyHint>{dictionaryCreateHintForType(policies, type)}</AppPolicyHint> : null}
        <MultiSelectAutocomplete
          ref={ref}
          id={id}
          items={selectItems}
          value={value}
          onChange={onChange}
          ariaLabel={label}
          placeholder={placeholder}
          disabled={isDisabled}
          creatable={creatable}
          error={error}
          onQueryChange={setQuery}
          onCreate={async (createdLabel) => {
            await handleCreate((item) => onChange([...value, item.id]), createdLabel)
          }}
          className={`${APP_INPUT_CLASS} ${fieldInvalidClass(hasError)}`}
        />
      </div>
    )
  },
)
