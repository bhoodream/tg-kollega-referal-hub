import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react'
import { AnchoredPopover } from './AnchoredPopover'
import {
  DropdownCheck,
  DropdownChevron,
  dropdownOptionClassName,
  dropdownPanelClassName,
} from './dropdownMenu'
import { useDropdownDismiss } from './useDropdownDismiss'

export type SelectItem = {
  readonly id: string
  readonly label: string
}

export type SelectProps = {
  readonly items: readonly SelectItem[]
  readonly value: string
  readonly onChange: (id: string) => void
  readonly label?: string
  readonly placeholder?: string
  readonly disabled?: boolean
  readonly ariaLabel?: string
  readonly className?: string
  readonly id?: string
}

const emptyOptionKey = '__empty__'

function optionKey(id: string): string {
  return id === '' ? emptyOptionKey : id
}

export function Select({
  items,
  value,
  onChange,
  label,
  placeholder = '',
  disabled = false,
  ariaLabel,
  className,
  id,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLElement | null>(null)
  const reactId = useId()
  const listId = `${reactId}-listbox`
  const triggerId = id ?? `${reactId}-trigger`
  const selectedItem = items.find((item) => item.id === value)
  const selectedLabel = selectedItem?.label ?? (value === '' ? placeholder : value)
  const selectedIndex = items.findIndex((item) => item.id === value)

  const optionDomId = (idValue: string): string => `${listId}-option-${optionKey(idValue)}`

  const activeItem = isOpen ? items[highlightedIndex] : undefined
  const activeDescendant = activeItem ? optionDomId(activeItem.id) : undefined

  const openDropdown = () => {
    if (disabled) {
      return
    }
    setHighlightedIndex(selectedIndex >= 0 ? selectedIndex : 0)
    setIsOpen(true)
  }

  const closeDropdown = () => {
    setIsOpen(false)
    setHighlightedIndex(-1)
  }

  useDropdownDismiss({
    isOpen,
    onClose: closeDropdown,
    rootRef,
    triggerRef,
    panelRef,
  })

  const selectItem = (idValue: string) => {
    if (disabled) {
      return
    }
    onChange(idValue)
    closeDropdown()
    triggerRef.current?.focus()
  }

  const moveHighlight = (delta: number) => {
    if (items.length === 0) {
      return
    }
    setHighlightedIndex((current) => {
      if (current < 0) {
        return delta > 0 ? 0 : items.length - 1
      }
      const next = current + delta
      if (next < 0) {
        return items.length - 1
      }
      if (next >= items.length) {
        return 0
      }
      return next
    })
  }

  const activateHighlighted = () => {
    const item = items[highlightedIndex]
    if (!item) {
      return
    }
    selectItem(item.id)
  }

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (isOpen) {
        moveHighlight(1)
      } else {
        openDropdown()
      }
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (isOpen) {
        moveHighlight(-1)
      } else {
        openDropdown()
      }
      return
    }

    if (event.key === 'Enter' || event.key === ' ') {
      if (isOpen) {
        event.preventDefault()
        activateHighlighted()
      }
    }
  }

  const triggerClassName = [
    'relative inline-flex w-full items-center overflow-hidden pr-10 text-left',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  const showPanel = isOpen && !disabled

  return (
    <div
      ref={rootRef}
      className={label ? 'relative space-y-1 text-sm' : 'relative min-w-0 flex-1'}
    >
      {label ? (
        <label htmlFor={triggerId} className="text-ink-muted">
          {label}
        </label>
      ) : null}
      <button
        ref={triggerRef}
        type="button"
        id={triggerId}
        disabled={disabled}
        className={triggerClassName}
        role="combobox"
        aria-label={ariaLabel ?? label}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-activedescendant={activeDescendant}
        onClick={() => {
          if (isOpen) {
            closeDropdown()
            return
          }
          openDropdown()
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="min-w-0 flex-1 truncate">{selectedLabel}</span>
        <DropdownChevron />
      </button>
      <AnchoredPopover
        open={showPanel}
        anchorRef={triggerRef}
        panelRef={panelRef}
        matchWidth
        className={dropdownPanelClassName}
      >
        <ul id={listId} role="listbox" className="py-1">
          {items.map((item, index) => {
            const active = item.id === value
            const highlighted = highlightedIndex === index
            return (
              <li key={optionKey(item.id)}>
                <button
                  type="button"
                  id={optionDomId(item.id)}
                  role="option"
                  aria-selected={active}
                  className={dropdownOptionClassName({ highlighted, selected: active })}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectItem(item.id)}
                >
                  <span>{item.label}</span>
                  {active ? <DropdownCheck /> : null}
                </button>
              </li>
            )
          })}
        </ul>
      </AnchoredPopover>
    </div>
  )
}
