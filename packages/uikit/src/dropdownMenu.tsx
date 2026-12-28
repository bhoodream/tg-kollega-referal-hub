import { type CSSProperties } from 'react'

export type DropdownOptionState = {
  readonly highlighted: boolean
  readonly selected?: boolean
  readonly create?: boolean
}

export const dropdownPanelClassName =
  'pointer-events-auto rounded-xl border border-border bg-surface shadow-lg'

export function dropdownOptionClassName(state: DropdownOptionState): string {
  const layout = state.create
    ? 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-accent hover:bg-accent-soft'
    : 'flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-accent-soft'
  const highlighted = state.highlighted ? 'bg-accent-soft' : ''
  const selected = state.create ? '' : state.selected ? 'bg-accent/10 text-accent' : 'text-ink'

  return [layout, highlighted, selected].filter(Boolean).join(' ')
}

const chevronStyle: CSSProperties = {
  position: 'absolute',
  right: 12,
  top: '50%',
  transform: 'translateY(-50%)',
  pointerEvents: 'none',
  opacity: 0.6,
}

export const DropdownChevron = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    style={chevronStyle}
  >
    <path d="M4 6l4 4 4-4" />
  </svg>
)

export const DropdownCheck = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 16 16"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
  >
    <path d="M3.5 8.5l3 3 6-6" />
  </svg>
)
