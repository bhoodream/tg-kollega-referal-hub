import { beforeEach, describe, expect, it, vi } from 'vitest'

const { hubConfigMock } = vi.hoisted(() => ({
  hubConfigMock: {
    features: { dictionaryCreate: true },
    policies: { content: { dictionaryName: 100 } },
  },
}))

vi.mock('./hubConfig', () => ({
  getHubConfig: vi.fn(() => hubConfigMock),
}))

vi.mock('./quotaService', () => ({
  assertDictionaryCreateQuota: vi.fn(),
}))

vi.mock('./db', () => ({
  query: vi.fn(),
}))

import { query } from './db'
import { assertDictionaryCreateQuota } from './quotaService'
import { createDictionaryItem, listDictionary } from './dictionaryService'

const dictionaryRow = {
  id: 12,
  name: 'Go Developers',
  slug: 'go-developers',
  status: 'published',
  sort: null,
}

describe('dictionaryService', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    hubConfigMock.features.dictionaryCreate = true
  })

  it('lists a dictionary filtering by ILIKE on search without status condition', async () => {
    vi.mocked(query).mockResolvedValueOnce([dictionaryRow])

    const items = await listDictionary('skills', '  go  ')

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE name ILIKE '%' || $1 || '%'"),
      ['go'],
    )
    expect(query).toHaveBeenCalledWith(
      expect.not.stringContaining("WHERE status = 'published'"),
      ['go'],
    )
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('FROM tr_skills'),
      ['go'],
    )
    expect(items).toEqual([
      { id: '12', name: 'Go Developers', slug: 'go-developers', status: 'published', sort: null },
    ])
  })

  it('lists a dictionary filtering published without search', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await listDictionary('companies')

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE status = 'published'"),
      [],
    )
    expect(query).toHaveBeenCalledWith(expect.not.stringContaining('ILIKE'), [])
    expect(query).toHaveBeenCalledWith(expect.stringContaining('FROM tr_companies'), [])
  })

  it('treats a whitespace-only search as no search and filters published', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await listDictionary('skills', '   ')

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE status = 'published'"),
      [],
    )
    expect(query).toHaveBeenCalledWith(expect.not.stringContaining('ILIKE'), [])
  })

  it('sorts by sort, name and caps the list at 100 in SQL', async () => {
    vi.mocked(query).mockResolvedValueOnce([])

    await listDictionary('grades')

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining('ORDER BY sort, name LIMIT 100'),
      [],
    )
  })

  it('returns an existing item on case-insensitive duplicate without inserting', async () => {
    vi.mocked(query).mockResolvedValueOnce([{ id: 7, name: 'go developers' }])

    const item = await createDictionaryItem('skills', 'Go Developers')

    expect(query).toHaveBeenCalledTimes(1)
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE name ILIKE '%' || $1 || '%' LIMIT 5"),
      ['Go Developers'],
    )
    expect(assertDictionaryCreateQuota).toHaveBeenCalled()
    expect(item).toEqual({ id: '7', name: 'go developers' })
  })

  it('inserts a new item with slug and published status', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([dictionaryRow])

    const item = await createDictionaryItem('skills', 'Go Developers')

    expect(query).toHaveBeenCalledTimes(2)
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('INSERT INTO tr_skills'),
      ['Go Developers', 'go-developers'],
    )
    expect(query).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining("'published'"),
      ['Go Developers', 'go-developers'],
    )
    expect(item).toEqual({
      id: '12',
      name: 'Go Developers',
      slug: 'go-developers',
      status: 'published',
      sort: null,
    })
  })
})
