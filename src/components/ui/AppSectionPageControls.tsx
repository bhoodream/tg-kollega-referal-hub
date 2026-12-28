import React from 'react'
import { resolveListPagination } from '../../lib/listPagination'
import { APP_CHROME_ICON_BUTTON_SM_CLASS } from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'

type AppSectionPageControlsProps = {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export const AppSectionPageControls: React.FC<AppSectionPageControlsProps> = ({
  page,
  pageSize,
  total,
  onPageChange,
}) => {
  const { totalPages, hasMultiplePages } = resolveListPagination(page, pageSize, total)

  if (!hasMultiplePages) {
    return null
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="Предыдущая страница"
        className={APP_CHROME_ICON_BUTTON_SM_CLASS}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <AppIcon name="ChevronLeft" size="sm" />
      </button>
      <span className="min-w-[2.25rem] text-center text-xs font-medium text-ink-muted">
        {page}/{totalPages}
      </span>
      <button
        type="button"
        aria-label="Следующая страница"
        className={APP_CHROME_ICON_BUTTON_SM_CLASS}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <AppIcon name="ChevronRight" size="sm" />
      </button>
    </div>
  )
}
