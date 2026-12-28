import { describe, expect, it } from 'vitest'
import { queryKeys } from './queryKeys'

describe('queryKeys', () => {
  it('builds stable opportunity list keys', () => {
    const params = { mine: true, page: 1, pageSize: 50 }
    expect(queryKeys.opportunities.list(params)).toEqual(['opportunities', 'list', params])
  })

  it('builds opportunity detail keys with perspective', () => {
    expect(queryKeys.opportunities.detail('42', 'referrer')).toEqual([
      'opportunities',
      'detail',
      '42',
      'referrer',
    ])
  })

  it('builds request detail keys with direction', () => {
    expect(queryKeys.requests.detail('incoming', '7')).toEqual([
      'referral-requests',
      'detail',
      'incoming',
      '7',
    ])
  })

  it('builds dictionary keys with search', () => {
    expect(queryKeys.dictionaries('roles', 'front')).toEqual(['dictionaries', 'roles', 'front'])
  })
})
