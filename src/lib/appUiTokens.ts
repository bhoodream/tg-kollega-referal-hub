export const PAGE_GUTTER = 'px-3'

export const APP_MAIN_BASE_CLASS =
  'flex-1 min-h-0 overflow-y-auto overscroll-y-contain pb-[calc(5.75rem+env(safe-area-inset-bottom))]'

export const buildAppMainClass = (hasModeBar: boolean): string =>
  [
    APP_MAIN_BASE_CLASS,
    hasModeBar
      ? 'pt-[calc(6.5rem+env(safe-area-inset-top))]'
      : 'pt-[calc(4rem+env(safe-area-inset-top))]',
  ].join(' ')

/** @deprecated Use buildAppMainClass for overlay chrome layout */
export const APP_MAIN_CLASS = `${APP_MAIN_BASE_CLASS} pt-2`

export const APP_FLOATING_GLASS_CLASS =
  'border border-border/35 bg-surface/55 shadow-[var(--shadow-soft)] backdrop-blur-2xl backdrop-saturate-150'

export const APP_FLOATING_BAR_CLASS = `rounded-[1.75rem] ${APP_FLOATING_GLASS_CLASS}`

export const APP_FLOATING_CHROME_LAYER_CLASS =
  'pointer-events-none fixed inset-x-0 top-0 z-30 bg-transparent'

export const APP_FLOATING_CHROME_CLASS = 'bg-transparent px-3 pb-2 pt-2'

export const APP_MODE_BAR_CLASS =
  'pointer-events-auto w-full shrink-0 bg-surface/95 px-3 py-1 pt-[max(0.375rem,env(safe-area-inset-top))] backdrop-blur-md'

export const APP_HEADER_CLASS =
  'w-full shrink-0 border-b border-border/30 bg-header-scrim backdrop-blur-lg'

export const APP_SUPPORT_ICON_CHIP_CLASS =
  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-support/22 text-support'

export const APP_SUPPORT_CARD_CLASS =
  'overflow-hidden rounded-2xl border border-support/28 bg-gradient-to-br from-support/20 via-support/8 to-surface/95 shadow-[0_16px_36px_-28px_var(--color-support)]'

export const APP_SUPPORT_CARD_INTERACTIVE_CLASS =
  `${APP_SUPPORT_CARD_CLASS} text-left transition-colors hover:from-support/26 cursor-pointer`

export const APP_SUPPORT_LABEL_CLASS =
  'text-[10px] font-semibold uppercase tracking-widest text-support/90'

export const APP_SUPPORT_CHROME_CTA_CLASS =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-support/45 bg-support/18 text-support shadow-[0_8px_20px_-14px_var(--color-support)] transition-colors hover:bg-support/28 cursor-pointer'

export const APP_BOTTOM_NAV_CLASS =
  'fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30'

export const APP_FLOATING_NAV_INNER_CLASS =
  `${APP_FLOATING_BAR_CLASS} grid gap-1 p-1.5`

export const APP_LIST_ROW_CLASS =
  'app-list-row flex w-full items-center gap-3 rounded-2xl border border-border/35 bg-surface/90 px-3 py-2.5 text-left transition-colors hover:bg-surface'

export const APP_SEGMENTED_CONTROL_CLASS = 'app-segmented-control'

export const APP_SEGMENTED_OPTION_CLASS = 'app-segmented-option'

export const APP_SEGMENTED_OPTION_ACTIVE_CLASS = 'app-segmented-option--active'

export const APP_STACK_HEADER_CLASS =
  'flex shrink-0 items-center gap-2 border-b border-border/25 px-3 py-2.5 pt-[max(0.5rem,env(safe-area-inset-top))]'

export const APP_STACK_MAIN_CLASS =
  'flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-3 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]'

export const APP_BOTTOM_TAB_CLASS = 'bottom-tab'

export const APP_BOTTOM_TAB_ACTIVE_CLASS = 'bottom-tab--active'

export const APP_CARD_CLASS = 'app-card rounded-2xl'

export const APP_SECTION_LABEL_CLASS =
  'inline-flex items-center gap-1.5 text-[10px] uppercase tracking-widest font-medium text-accent/80'

export const APP_PRIMARY_CTA_CLASS =
  'btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

export const APP_SECONDARY_CTA_CLASS =
  'btn-secondary inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

export const APP_GHOST_CTA_CLASS =
  'btn-ghost inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed'

export const APP_INPUT_CLASS = 'app-input'
export const APP_FIELD_ROOT_ATTR = 'data-app-field'
export const APP_FIELD_INVALID_CLASS = 'app-field-invalid'
export const APP_FIELD_INVALID_RATING_CLASS = 'app-field-invalid-rating'

export const fieldInvalidClass = (invalid: boolean): string =>
  invalid ? APP_FIELD_INVALID_CLASS : ''

export const APP_SELECT_CLASS = 'app-select'

export const APP_CHECKBOX_CLASS = 'app-checkbox'

export const APP_TEXTAREA_CLASS = 'app-input min-h-20 resize-y'

export const APP_CHROME_ICON_BUTTON_CLASS =
  'inline-flex items-center justify-center rounded-full border border-border/50 bg-surface/80 text-ink-muted hover:text-ink hover:bg-surface transition-colors cursor-pointer'

export const APP_CHROME_ICON_BUTTON_SM_CLASS = `${APP_CHROME_ICON_BUTTON_CLASS} h-9 w-9`

export const APP_EMPTY_STATE_CLASS =
  'flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border/60 bg-surface/50 px-4 py-8 text-center text-sm text-ink-muted'

export const APP_SKELETON_CLASS = 'animate-pulse rounded-xl bg-skeleton'

export const APP_TOAST_SUCCESS_CLASS =
  'flex items-start gap-2 rounded-xl border border-success/30 bg-success/10 px-3 py-2 text-sm text-success'

export const APP_TOAST_ERROR_CLASS =
  'flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger'
