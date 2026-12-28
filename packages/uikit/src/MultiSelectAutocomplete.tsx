import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { AnchoredPopover } from './AnchoredPopover'
import {
  DropdownCheck,
  DropdownChevron,
  dropdownOptionClassName,
  dropdownPanelClassName,
} from './dropdownMenu'
import { useDropdownDismiss } from './useDropdownDismiss'

export type MultiSelectItem = {
  readonly id: string
  readonly label: string
}

export type MultiSelectAutocompleteProps = {
  readonly items: readonly MultiSelectItem[]
  readonly value: readonly string[]
  readonly onChange: (ids: string[]) => void
  readonly label?: string
  readonly placeholder?: string
  readonly disabled?: boolean
  readonly creatable?: boolean
  readonly onCreate?: (label: string) => void | Promise<void>
  readonly onQueryChange?: (query: string) => void
  readonly ariaLabel?: string
  readonly className?: string
  readonly id?: string
  readonly error?: string
  readonly emptyText?: string
  readonly createLabel?: (query: string) => string
}

const CREATE_OPTION_ID = '__create__'

const defaultCreateLabel = (query: string): string => `Добавить «${query}»`

const CloseIcon = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
  >
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
)

export const MultiSelectAutocomplete = forwardRef<HTMLInputElement, MultiSelectAutocompleteProps>(
  function MultiSelectAutocomplete(
    {
      items,
      value,
      onChange,
      label,
      placeholder = 'Поиск и выбор',
      disabled = false,
      creatable = false,
      onCreate,
      onQueryChange,
      ariaLabel,
      className,
      id,
      error,
      emptyText = 'Ничего не найдено',
      createLabel = defaultCreateLabel,
    },
    ref,
  ) {
    const [query, setQueryState] = useState('')
    const setQuery = (next: string) => {
      setQueryState(next)
      onQueryChange?.(next)
    }
    const [isOpen, setIsOpen] = useState(false)
    const [highlightedIndex, setHighlightedIndex] = useState(-1)
    const rootRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLDivElement>(null)
    const panelRef = useRef<HTMLElement | null>(null)
    const inputRef = useRef<HTMLInputElement | null>(null)
    const reactId = useId()
    const listId = `${reactId}-listbox`
    const inputId = id ?? `${reactId}-input`
    const errorId = `${inputId}-error`
    const hasError = Boolean(error)
    const trimmedQuery = query.trim()
    const normalizedQuery = trimmedQuery.toLowerCase()

    const filteredItems = items.filter((item) =>
      item.label.toLowerCase().includes(normalizedQuery),
    )

    const itemById = new Map(items.map((item) => [item.id, item]))
    const selectedItems = value.map((itemId) => itemById.get(itemId) ?? { id: itemId, label: itemId })
    const showCreateRow = creatable && Boolean(trimmedQuery)
    const showEmptyText = filteredItems.length === 0 && !showCreateRow
    const selectedLabelSet = new Set(
      selectedItems.map((item) => item.label.toLowerCase()),
    )
    // Enter with a non-empty typed value adds it via the same «Добавить» path
    // (handleCreateClick) when there is nothing to activate in the panel and
    // the typed text does not match an already selected chip.
    const canAddTypedValue =
      creatable &&
      Boolean(onCreate) &&
      Boolean(trimmedQuery) &&
      filteredItems.length === 0 &&
      !selectedLabelSet.has(normalizedQuery)

    const optionKeys = [
      ...filteredItems.map((item) => item.id),
      ...(showCreateRow ? [CREATE_OPTION_ID] : []),
    ]

    const optionDomId = (optionKey: string): string =>
      optionKey === CREATE_OPTION_ID
        ? `${listId}-option-create`
        : `${listId}-option-${optionKey}`

    const activeOptionKey = optionKeys[highlightedIndex]
    const activeDescendant =
      isOpen && activeOptionKey !== undefined ? optionDomId(activeOptionKey) : undefined

    useEffect(() => {
      setHighlightedIndex(-1)
    }, [query, filteredItems.length, showCreateRow])

    useEffect(() => {
      if (optionKeys.length === 0) {
        if (highlightedIndex !== -1) {
          setHighlightedIndex(-1)
        }
        return
      }
      if (highlightedIndex >= optionKeys.length) {
        setHighlightedIndex(optionKeys.length - 1)
      }
    }, [highlightedIndex, optionKeys.length])

    const openDropdown = () => {
      if (!disabled) {
        setIsOpen(true)
      }
    }

    const closeDropdown = () => {
      setIsOpen(false)
    }

    useDropdownDismiss({
      isOpen,
      onClose: closeDropdown,
      rootRef,
      triggerRef,
      panelRef,
    })

    const toggle = (selectedId: string) => {
      if (disabled) {
        return
      }
      if (value.includes(selectedId)) {
        onChange(value.filter((itemId) => itemId !== selectedId))
        return
      }
      onChange([...value, selectedId])
    }

    const removeChip = (event: MouseEvent<HTMLButtonElement>, selectedId: string) => {
      event.stopPropagation()
      toggle(selectedId)
      inputRef.current?.focus()
    }

    const handleCreateClick = () => {
      if (!creatable || !trimmedQuery || !onCreate) {
        return
      }
      void Promise.resolve(onCreate(trimmedQuery)).then(() => {
        setQuery('')
      }).catch(() => {})
    }

    const moveHighlight = (delta: number) => {
      if (optionKeys.length === 0) {
        return
      }
      setHighlightedIndex((current) => {
        if (current < 0) {
          return delta > 0 ? 0 : optionKeys.length - 1
        }
        const next = current + delta
        if (next < 0) {
          return optionKeys.length - 1
        }
        if (next >= optionKeys.length) {
          return 0
        }
        return next
      })
    }

    const activateHighlighted = () => {
      const optionKey = optionKeys[highlightedIndex]
      if (!optionKey) {
        return
      }
      if (optionKey === CREATE_OPTION_ID) {
        handleCreateClick()
        return
      }
      toggle(optionKey)
    }

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        openDropdown()
        if (isOpen) {
          moveHighlight(1)
        } else {
          setHighlightedIndex(0)
        }
        return
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault()
        openDropdown()
        if (isOpen) {
          moveHighlight(-1)
        } else {
          setHighlightedIndex(Math.max(0, optionKeys.length - 1))
        }
        return
      }

      if (event.key === 'Enter') {
        if (isOpen && optionKeys.length > 0) {
          event.preventDefault()
          if (highlightedIndex >= 0) {
            activateHighlighted()
          } else if (canAddTypedValue) {
            handleCreateClick()
          }
          return
        }
        if (canAddTypedValue) {
          event.preventDefault()
          handleCreateClick()
        }
        return
      }

      if (event.key === 'Backspace' && query === '' && value.length > 0) {
        event.preventDefault()
        onChange(value.slice(0, -1))
      }
    }

    const fieldClassName = [
      'relative flex min-h-11 flex-wrap items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 pr-10 text-sm outline-none',
      hasError ? 'border-red-500' : '',
      disabled ? 'opacity-60' : '',
      className ?? '',
    ]
      .filter(Boolean)
      .join(' ')

    const resolvedPlaceholder = selectedItems.length ? '' : placeholder
    const showPanel = isOpen && !disabled

    return (
      <div ref={rootRef} className="relative space-y-1 text-sm">
        {label ? (
          <label htmlFor={inputId} className="text-ink-muted">
            {label}
          </label>
        ) : null}
        <div
          ref={triggerRef}
          className={fieldClassName}
          aria-invalid={hasError || undefined}
          aria-describedby={hasError ? errorId : undefined}
          onClick={openDropdown}
        >
          {selectedItems.map((item) => (
            <button
              key={item.id}
              type="button"
              disabled={disabled}
              aria-label={`Удалить ${item.label}`}
              onClick={(event) => removeChip(event, item.id)}
              className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent"
            >
              <span>{item.label}</span>
              <CloseIcon />
            </button>
          ))}
          <input
            ref={(node) => {
              inputRef.current = node
              if (typeof ref === 'function') {
                ref(node)
              } else if (ref) {
                ref.current = node
              }
            }}
            id={inputId}
            value={query}
            disabled={disabled}
            onChange={(event) => {
              setQuery(event.target.value)
              openDropdown()
            }}
            onFocus={openDropdown}
            onKeyDown={handleInputKeyDown}
            placeholder={resolvedPlaceholder}
            className="min-w-[6rem] flex-1 border-0 bg-transparent p-0 text-sm outline-none focus:outline-none focus:ring-0"
            role="combobox"
            aria-label={ariaLabel ?? label}
            aria-expanded={isOpen}
            aria-controls={listId}
            aria-activedescendant={activeDescendant}
            aria-invalid={hasError || undefined}
            aria-describedby={hasError ? errorId : undefined}
            aria-autocomplete="list"
          />
          <DropdownChevron />
        </div>
        {hasError ? (
          <p id={errorId} className="text-xs text-red-500" role="alert">
            {error}
          </p>
        ) : null}
        <AnchoredPopover
          open={showPanel}
          anchorRef={triggerRef}
          panelRef={panelRef}
          matchWidth
          className={dropdownPanelClassName}
        >
          <ul
            id={listId}
            role="listbox"
            aria-multiselectable="true"
            className="py-1"
          >
            {filteredItems.map((item, index) => {
              const active = value.includes(item.id)
              const highlighted = highlightedIndex === index
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    id={optionDomId(item.id)}
                    role="option"
                    aria-selected={active}
                    className={dropdownOptionClassName({ highlighted, selected: active })}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => toggle(item.id)}
                  >
                    <span>{item.label}</span>
                    {active ? <DropdownCheck /> : null}
                  </button>
                </li>
              )
            })}
            {showCreateRow ? (
              <li>
                <button
                  type="button"
                  id={optionDomId(CREATE_OPTION_ID)}
                  role="option"
                  aria-selected={false}
                  className={dropdownOptionClassName({
                    highlighted: highlightedIndex === filteredItems.length,
                    create: true,
                  })}
                  onMouseEnter={() => setHighlightedIndex(filteredItems.length)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={handleCreateClick}
                >
                  <span aria-hidden="true">+</span>
                  <span>{createLabel(trimmedQuery)}</span>
                </button>
              </li>
            ) : null}
            {showEmptyText ? (
              <li className="px-3 py-2 text-sm text-ink-muted">{emptyText}</li>
            ) : null}
          </ul>
        </AnchoredPopover>
      </div>
    )
  },
)
