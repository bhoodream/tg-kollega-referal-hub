import React from 'react'
import { AppButton } from './AppButton'

type AppListPaginationProps = {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export const AppListPagination: React.FC<AppListPaginationProps> = ({
  page,
  pageSize,
  total,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  if (totalPages <= 1) {
    return null
  }

  return (
    <div className="flex items-center justify-between gap-3 pt-1">
      <AppButton
        variant="ghost"
        icon="ChevronLeft"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Назад
      </AppButton>
      <span className="text-xs font-medium text-ink-muted">
        Страница {page} из {totalPages}
      </span>
      <AppButton
        variant="ghost"
        icon="ChevronRight"
        iconPosition="end"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Вперёд
      </AppButton>
    </div>
  )
}
