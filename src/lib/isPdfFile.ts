const PDF_MIME_TYPES = new Set(['application/pdf', 'application/octet-stream'])

const hasPdfExtension = (name: string): boolean => name.toLowerCase().endsWith('.pdf')

export const isPdfFile = (file: { type?: string; name?: string }): boolean => {
  const mimeType = file.type?.trim() ?? ''
  const fileName = file.name?.trim() ?? ''

  if (mimeType === 'application/pdf') {
    return true
  }

  if (!mimeType && hasPdfExtension(fileName)) {
    return true
  }

  if (mimeType === 'application/octet-stream' && hasPdfExtension(fileName)) {
    return true
  }

  return PDF_MIME_TYPES.has(mimeType) && hasPdfExtension(fileName)
}
