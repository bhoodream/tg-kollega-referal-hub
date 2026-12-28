export const chunkListItems = <T,>(items: T[], pageSize: number): T[][] => {
  if (items.length === 0) {
    return []
  }

  const safePageSize = Math.max(1, pageSize)
  const pages: T[][] = []

  for (let index = 0; index < items.length; index += safePageSize) {
    pages.push(items.slice(index, index + safePageSize))
  }

  return pages
}
