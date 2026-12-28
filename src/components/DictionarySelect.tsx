import React, { forwardRef } from 'react'
import { useDictionarySelect } from '../hooks/useDictionarySelect'
import { APP_FIELD_ROOT_ATTR, APP_INPUT_CLASS, fieldInvalidClass } from '../lib/appUiTokens'
import { AppIcon } from './icons/AppIcon'
import { AppFieldError, resolveFieldErrorId } from './ui/AppFieldError'
import { AppPolicyHint } from './ui/AppPolicyHint'
import type { DictionaryItem } from '../lib/types'
import { dictionaryCreateHintForType } from '../lib/policyHintLabels'

type CreatableSelectProps = {
  type: Parameters<typeof useDictionarySelect>[0]['type']
  label: string
  value: string
  onChange: (id: string) => void
  creatable?: boolean
  disabled?: boolean
  seedItems?: DictionaryItem[]
  error?: string
  id?: string
}

export const DictionarySelect = forwardRef<HTMLInputElement, CreatableSelectProps>(
  function DictionarySelect(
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
      query,
      setQuery,
      isOpen,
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
    } = useDictionarySelect({ type, creatable, disabled, seedItems })

    const selectedItem = value ? knownItems[value] : undefined
    const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-')
    const errorId = resolveFieldErrorId(inputId)
    const hasError = Boolean(error)

    const handleSelect = (selectedId: string) => {
      if (isDisabled) {
        return
      }
      onChange(selectedId)
      closeDropdown()
    }

    const inputValue = isOpen ? query : selectedItem?.name ?? ''
    const placeholder =
      isLoading || isDebouncing ? 'Загрузка…' : 'Начните вводить для поиска'

    return (
      <div ref={rootRef} className="relative space-y-1 text-sm" {...{ [APP_FIELD_ROOT_ATTR]: '' }}>
        <span className="text-ink-muted">{label}</span>
        {creatable ? <AppPolicyHint>{dictionaryCreateHintForType(policies, type)}</AppPolicyHint> : null}
        <div ref={triggerRef} className="relative">
          <input
            ref={ref}
            id={inputId}
            value={inputValue}
            disabled={isDisabled}
            onChange={(event) => {
              setQuery(event.target.value)
              openDropdown()
            }}
            onFocus={openDropdown}
            placeholder={placeholder}
            className={`${APP_INPUT_CLASS} ${fieldInvalidClass(hasError)} pr-10 ${isDisabled ? 'opacity-60' : ''}`}
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError ? errorId : undefined}
          />
          <AppIcon
            name="ChevronDown"
            size="sm"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
          />
        </div>
        <AppFieldError id={errorId} error={error} />
        {isOpen && !isDisabled ? (
          <ul
            ref={panelRef}
            id={listId}
            role="listbox"
            className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-border bg-surface py-1 shadow-lg"
          >
            <li>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm text-ink-muted hover:bg-bg"
                onClick={() => handleSelect('')}
              >
                Не выбрано
              </button>
            </li>
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={item.id === value}
                  className={`w-full px-3 py-2 text-left text-sm hover:bg-bg ${
                    item.id === value ? 'bg-accent/10 text-accent' : 'text-ink'
                  }`}
                  onClick={() => handleSelect(item.id)}
                >
                  {item.name}
                </button>
              </li>
            ))}
            {creatable && query.trim() ? (
              <li>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-accent hover:bg-bg"
                  onClick={() => void handleCreate((item) => onChange(item.id))}
                >
                  <AppIcon name="Plus" size="xs" />
                  <span>Добавить «{query.trim()}»</span>
                </button>
              </li>
            ) : null}
            {!items.length && !creatable ? (
              <li className="px-3 py-2 text-sm text-ink-muted">Ничего не найдено</li>
            ) : null}
          </ul>
        ) : null}
      </div>
    )
  },
)
