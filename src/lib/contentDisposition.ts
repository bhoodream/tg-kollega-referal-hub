const ASCII_FILENAME_PATTERN = /^[\x20-\x7E]+$/

const sanitizeFilename = (filename: string): string => filename.replace(/"/g, '')

const toAsciiFallbackFilename = (filename: string): string => {
  const ascii = sanitizeFilename(filename).replace(/[^\x20-\x7E]/g, '_').replace(/\s+/g, ' ').trim()
  return ascii || 'download.pdf'
}

export const buildInlineContentDisposition = (filename: string): string => {
  const safeFilename = sanitizeFilename(filename)

  if (ASCII_FILENAME_PATTERN.test(safeFilename)) {
    return `inline; filename="${safeFilename}"`
  }

  const fallback = toAsciiFallbackFilename(safeFilename)
  const encoded = encodeURIComponent(safeFilename)

  return `inline; filename="${fallback}"; filename*=UTF-8''${encoded}`
}
