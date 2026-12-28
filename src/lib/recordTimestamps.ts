export type RecordTimestampsInput = {
  date_created?: string | null
  date_updated?: string | null
}

export type RecordTimestampParts = {
  created?: string
  updated?: string
}

const dateTimeFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export const formatRecordDateTime = (value: string): string => {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return value
  }
  return dateTimeFormatter.format(date)
}

export const readRecordTimestampParts = (
  input: RecordTimestampsInput,
): RecordTimestampParts | null => {
  const parts: RecordTimestampParts = {}

  if (input.date_created?.trim()) {
    parts.created = `Создано ${formatRecordDateTime(input.date_created)}`
  }

  if (
    input.date_updated?.trim() &&
    input.date_updated !== input.date_created
  ) {
    parts.updated = `Обновлено ${formatRecordDateTime(input.date_updated)}`
  }

  return parts.created || parts.updated ? parts : null
}

export const formatRecordTimestampsMeta = (input: RecordTimestampsInput): string | null => {
  const parts = readRecordTimestampParts(input)
  if (!parts) {
    return null
  }

  return [parts.created, parts.updated].filter(Boolean).join(' · ')
}

export const readRecordTimestamps = (
  record: RecordTimestampsInput,
): RecordTimestampsInput => ({
  date_created: record.date_created ?? null,
  date_updated: record.date_updated ?? null,
})
