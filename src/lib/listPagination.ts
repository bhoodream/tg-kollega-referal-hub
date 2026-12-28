export const DEFAULT_PAGE_SIZE = 5
export const MAX_PAGE_SIZE = 50
export const MAX_LIST_FETCH = 100

export type ListPageParams = {
  page: number
  pageSize: number
  offset: number
}

export type PaginatedResult<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
}

export const parseListPageParams = (
  searchParams: URLSearchParams,
  prefix = '',
): ListPageParams => {
  const pageKey = prefix ? `${prefix}Page` : 'page'
  const pageSizeKey = prefix ? `${prefix}PageSize` : 'pageSize'
  const sharedPageSize = Number(searchParams.get('pageSize'))

  const page = Math.max(1, Number(searchParams.get(pageKey)) || 1)
  const rawPageSize =
    Number(searchParams.get(pageSizeKey)) ||
    (prefix ? sharedPageSize : 0) ||
    DEFAULT_PAGE_SIZE
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, rawPageSize))
  const offset = (page - 1) * pageSize

  return { page, pageSize, offset }
}

export const toPaginatedResult = <T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number,
): PaginatedResult<T> => ({
  items,
  page,
  pageSize,
  total,
})

export const resolveListPagination = (
  page: number,
  pageSize: number,
  total: number,
): { page: number; pageSize: number; total: number; totalPages: number; hasMultiplePages: boolean } => {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  return {
    page,
    pageSize,
    total,
    totalPages,
    hasMultiplePages: totalPages > 1,
  }
}

export const slicePage = <T>(
  items: T[],
  page: number,
  pageSize: number,
): PaginatedResult<T> => {
  const total = items.length
  const offset = (page - 1) * pageSize

  return {
    items: items.slice(offset, offset + pageSize),
    page,
    pageSize,
    total,
  }
}
