import { describe, expect, it } from 'vitest'
import { formatRecordDateTime, formatRecordTimestampsMeta } from './recordTimestamps'

describe('recordTimestamps', () => {
  it('formats timestamps in Russian locale', () => {
    expect(formatRecordDateTime('2024-06-28T10:30:00.000Z')).toMatch(/28\.06\.2024/)
  })

  it('builds created and updated labels', () => {
    const result = formatRecordTimestampsMeta({
      date_created: '2024-06-28T10:30:00.000Z',
      date_updated: '2024-06-29T12:00:00.000Z',
    })

    expect(result).toContain('Создано')
    expect(result).toContain('Обновлено')
    expect(result).toContain('28.06.2024')
    expect(result).toContain('29.06.2024')
  })

  it('hides updated label when it matches created', () => {
    const iso = '2024-06-28T10:30:00.000Z'
    expect(
      formatRecordTimestampsMeta({
        date_created: iso,
        date_updated: iso,
      }),
    ).toMatch(/^Создано 28\.06\.2024/)
  })

  it('returns null when no timestamps are available', () => {
    expect(formatRecordTimestampsMeta({})).toBeNull()
  })
})
