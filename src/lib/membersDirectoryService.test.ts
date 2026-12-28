import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_MATCHED_FIELDS } from './opportunityMatch'
import type { TrMember, TrOpportunity, TrProfile } from './types'

vi.mock('./db', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./db')>()),
  query: vi.fn(),
}))

vi.mock('./publicId', () => ({
  resolveInternalIdOrThrow: vi.fn(),
}))

vi.mock('./profileService', () => ({
  getProfileForMember: vi.fn(),
}))

vi.mock('./opportunityService', () => ({
  listOpportunities: vi.fn(),
}))

vi.mock('./memberDirectoryFeedback', () => ({
  countFeedbackAboutMembers: vi.fn(),
  listFeedbackAboutMember: vi.fn(),
}))

vi.mock('./memberDirectoryOpportunities', () => ({
  countPublishedOpportunitiesByReferrers: vi.fn(),
}))

vi.mock('./memberDirectoryDonations', () => ({
  countMembersWithDonations: vi.fn(),
  readMemberDonationMonthTotals: vi.fn(),
}))

vi.mock('./memberDetailOpportunities', () => ({
  readMemberDetailMatchProfile: vi.fn(),
  buildMemberDetailOpportunityCards: vi.fn(),
}))

import { query } from './db'
import { countFeedbackAboutMembers, listFeedbackAboutMember } from './memberDirectoryFeedback'
import { countPublishedOpportunitiesByReferrers } from './memberDirectoryOpportunities'
import { countMembersWithDonations, readMemberDonationMonthTotals } from './memberDirectoryDonations'
import {
  buildMemberDetailOpportunityCards,
  readMemberDetailMatchProfile,
} from './memberDetailOpportunities'
import { listOpportunities } from './opportunityService'
import { getProfileForMember } from './profileService'
import { resolveInternalIdOrThrow } from './publicId'
import {
  getMemberDetailEntry,
  getMemberDirectoryEntry,
  listMembersDirectory,
} from './membersDirectoryService'

/** Row exactly as node-pg returns it: `id` int4 → number, `telegram_id` int8 → string. */
const memberRow = {
  id: 2,
  public_id: 'member-pub-2',
  telegram_id: '900000001',
  display_name: 'Борис',
  telegram_username: 'boris',
  role: 'referrer' as const,
  is_active: true,
  photo_url: 'https://t.me/i/userpic/320/boris.svg',
}

/** Joined profile row per the profile SELECT shape (Task 3), plus `public_id`. */
const profileRow = {
  id: 20,
  public_id: 'profile-pub-20',
  member: 2,
  headline: 'Senior Go',
  experience_years: null,
  cv_url: null,
  profile_url: null,
  is_anonymous: false,
  search_status: 'active',
  company_id: null,
  company_name: null,
  role_id: null,
  role_name: null,
  grade_id: null,
  grade_name: null,
  location_id: null,
  location_name: null,
  work_format_id: null,
  work_format_name: null,
  skills: null,
}

/** getProfileForMember (Task 3) returns the profile with a flat member id and no public_id. */
const detailProfile: TrProfile = {
  id: '20',
  member: '2',
  headline: 'Senior Go',
  is_anonymous: false,
  search_status: 'active',
}

describe('listMembersDirectory', () => {
  beforeEach(() => {
    vi.mocked(query).mockReset()
    vi.mocked(countFeedbackAboutMembers).mockReset()
    vi.mocked(countFeedbackAboutMembers).mockResolvedValue(new Map())
    vi.mocked(countPublishedOpportunitiesByReferrers).mockReset()
    vi.mocked(countPublishedOpportunitiesByReferrers).mockResolvedValue(new Map())
    vi.mocked(countMembersWithDonations).mockReset()
    vi.mocked(countMembersWithDonations).mockResolvedValue(new Set())
  })

  it('returns paginated directory entries from SQL with photo url', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([{ count: '1' }])
      .mockResolvedValueOnce([profileRow])

    const result = await listMembersDirectory({ page: 1, pageSize: 10 })

    expect(result.total).toBe(1)
    expect(result.items).toHaveLength(1)
    expect(result.items[0]?.member.id).toBe('member-pub-2')
    expect(result.items[0]?.member.telegram_id).toBe(900_000_001)
    expect(result.items[0]?.photoUrl).toBe(memberRow.photo_url)
    expect(result.items[0]?.member.photo_url).toBeUndefined()
    expect(result.items[0]?.hasCvFile).toBe(false)
    expect(result.items[0]?.feedbackCount).toBe(0)
    expect(result.items[0]?.publishedOpportunityCount).toBe(0)
    expect(result.items[0]?.hasDonations).toBe(false)

    const [membersSql, membersParams] = vi.mocked(query).mock.calls[0]
    expect(membersSql).toContain('FROM tr_members')
    expect(membersSql).toContain('is_active = true OR is_active IS NULL')
    expect(membersSql).toContain('ORDER BY display_name, id')
    expect(membersSql).toContain('LIMIT $1 OFFSET $2')
    expect(membersParams).toEqual([10, 0])

    const [countSql, countParams] = vi.mocked(query).mock.calls[1]
    expect(countSql).toContain('SELECT COUNT(*) AS count FROM tr_members')
    expect(countSql).toContain('is_active = true OR is_active IS NULL')
    expect(countParams).toEqual([])

    const [profilesSql, profilesParams] = vi.mocked(query).mock.calls[2]
    expect(profilesSql).toContain('FROM tr_profiles p')
    expect(profilesSql).toContain('p.member = ANY($1::int[])')
    expect(profilesParams).toEqual([[2]])
  })

  it('includes published opportunity counts from directory aggregation', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([{ count: '1' }])
      .mockResolvedValueOnce([profileRow])
    vi.mocked(countPublishedOpportunitiesByReferrers).mockResolvedValueOnce(new Map([['2', 3]]))
    vi.mocked(countFeedbackAboutMembers).mockResolvedValueOnce(new Map([['2', 5]]))
    vi.mocked(countMembersWithDonations).mockResolvedValueOnce(new Set(['2']))

    const result = await listMembersDirectory({ page: 1, pageSize: 10 })

    expect(countPublishedOpportunitiesByReferrers).toHaveBeenCalledWith(['2'])
    expect(countFeedbackAboutMembers).toHaveBeenCalledWith(['2'])
    expect(countMembersWithDonations).toHaveBeenCalledWith(['2'])
    expect(result.items[0]?.publishedOpportunityCount).toBe(3)
    expect(result.items[0]?.feedbackCount).toBe(5)
    expect(result.items[0]?.hasDonations).toBe(true)
  })

  it('marks members with an external cv_url', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([{ count: '1' }])
      .mockResolvedValueOnce([
        {
          ...profileRow,
          cv_url: 'https://example.com/cv',
        },
      ])

    const result = await listMembersDirectory({ page: 1, pageSize: 10 })

    expect(result.items[0]?.hasCvFile).toBe(true)
  })

  it('hides photo url for anonymous profiles', async () => {
    vi.mocked(query)
      .mockResolvedValueOnce([memberRow])
      .mockResolvedValueOnce([{ count: '1' }])
      .mockResolvedValueOnce([
        {
          ...profileRow,
          is_anonymous: true,
          cv_url: 'https://example.com/cv.pdf',
        },
      ])

    const result = await listMembersDirectory({ page: 1, pageSize: 10 })

    expect(result.items[0]?.photoUrl).toBeNull()
    expect(result.items[0]?.hasCvFile).toBe(false)
    // The list fetch carries a flat member id, so redaction keeps it flat and
    // nulls the identity-bearing profile fields instead (expanded-member
    // redaction is covered in anonymousProfile.test.ts).
    expect(result.items[0]?.profile?.member).toBe('2')
    expect(result.items[0]?.profile?.cv_url).toBeNull()
  })

  it('distributes fetched profiles across members by member id', async () => {
    const otherMemberRow = { ...memberRow, id: 3, public_id: 'member-pub-3', display_name: 'Ася' }
    const otherProfileRow = {
      ...profileRow,
      id: 30,
      public_id: 'profile-pub-30',
      member: 3,
      headline: 'Junior QA',
    }
    vi.mocked(query)
      .mockResolvedValueOnce([memberRow, otherMemberRow])
      .mockResolvedValueOnce([{ count: '2' }])
      .mockResolvedValueOnce([profileRow, otherProfileRow])

    const result = await listMembersDirectory({ page: 1, pageSize: 10 })

    expect(result.total).toBe(2)
    expect(result.items).toHaveLength(2)
    expect(result.items[0]?.member.id).toBe('member-pub-2')
    expect(result.items[0]?.profile?.headline).toBe('Senior Go')
    expect(result.items[1]?.member.id).toBe('member-pub-3')
    expect(result.items[1]?.profile?.headline).toBe('Junior QA')
  })
})

describe('getMemberDirectoryEntry', () => {
  beforeEach(() => {
    vi.mocked(resolveInternalIdOrThrow).mockReset()
    vi.mocked(query).mockReset()
    vi.mocked(getProfileForMember).mockReset()
    vi.mocked(countMembersWithDonations).mockReset()
    vi.mocked(countMembersWithDonations).mockResolvedValue(new Set())
  })

  it('loads member by public id', async () => {
    vi.mocked(resolveInternalIdOrThrow).mockResolvedValueOnce('2')
    vi.mocked(query).mockResolvedValueOnce([memberRow])
    vi.mocked(getProfileForMember).mockResolvedValueOnce(detailProfile)

    const result = await getMemberDirectoryEntry('member-pub-2')

    expect(query).toHaveBeenCalledWith(expect.stringContaining('FROM tr_members'), [2])
    expect(result?.member.id).toBe('member-pub-2')
    expect(result?.profile?.headline).toBe('Senior Go')
    expect(result?.photoUrl).toBe(memberRow.photo_url)
  })

  it('returns null for inactive members', async () => {
    vi.mocked(resolveInternalIdOrThrow).mockResolvedValueOnce('2')
    vi.mocked(query).mockResolvedValueOnce([{ ...memberRow, is_active: false }])

    await expect(getMemberDirectoryEntry('member-pub-2')).resolves.toBeNull()
  })

  it("throws 'Not found' for an unknown public id", async () => {
    vi.mocked(resolveInternalIdOrThrow).mockRejectedValueOnce(new Error('Not found'))

    await expect(getMemberDirectoryEntry('missing-pub')).rejects.toThrow('Not found')
  })
})

const publishedOpportunity: TrOpportunity = {
  id: '101',
  public_id: 'opp-pub-1',
  referrer: {
    ...memberRow,
    id: '2',
    telegram_id: 900_000_001,
  },
  company: { id: '1', name: 'Acme' },
  title: 'Go Developer',
  status: 'published',
}

const publishedOpportunityListItem = {
  ...publishedOpportunity,
  matchScore: 0,
  matchedFields: EMPTY_MATCHED_FIELDS,
  matchedSkillIds: [] as string[],
}

const viewer: TrMember = {
  id: '10',
  public_id: 'viewer-pub',
  telegram_id: 900_000_010,
  display_name: 'Viewer',
  role: 'candidate',
}

describe('getMemberDetailEntry', () => {
  beforeEach(() => {
    vi.mocked(resolveInternalIdOrThrow).mockReset()
    vi.mocked(query).mockReset()
    vi.mocked(getProfileForMember).mockReset()
    vi.mocked(listOpportunities).mockReset()
    vi.mocked(readMemberDetailMatchProfile).mockReset()
    vi.mocked(buildMemberDetailOpportunityCards).mockReset()
    vi.mocked(countMembersWithDonations).mockReset()
    vi.mocked(countMembersWithDonations).mockResolvedValue(new Set())
    vi.mocked(readMemberDonationMonthTotals).mockReset()
    vi.mocked(readMemberDonationMonthTotals).mockResolvedValue({
      rubTotal: 0,
      starsTotal: 0,
      periodLabel: 'Июль 2026',
    })
  })

  it('includes published opportunities for the member', async () => {
    vi.mocked(resolveInternalIdOrThrow).mockResolvedValue('2')
    vi.mocked(query).mockResolvedValueOnce([memberRow])
    vi.mocked(getProfileForMember).mockResolvedValueOnce(detailProfile)
    vi.mocked(readMemberDetailMatchProfile).mockReturnValue(undefined)
    vi.mocked(listOpportunities).mockResolvedValueOnce({
      items: [publishedOpportunityListItem],
      total: 1,
      page: 1,
      pageSize: 100,
    })
    vi.mocked(buildMemberDetailOpportunityCards).mockResolvedValueOnce([
      {
        ...publishedOpportunity,
        id: 'opp-pub-1',
        myRequestStatus: 'new',
      },
    ])
    vi.mocked(listFeedbackAboutMember).mockResolvedValueOnce([])

    const result = await getMemberDetailEntry('member-pub-2', viewer, null)

    expect(readMemberDetailMatchProfile).toHaveBeenCalledWith(viewer, null, '2')
    expect(listOpportunities).toHaveBeenCalledWith({
      referrerId: '2',
      status: 'published',
      matchProfile: undefined,
      page: 1,
      pageSize: 100,
    })
    expect(buildMemberDetailOpportunityCards).toHaveBeenCalledWith(
      viewer,
      null,
      [publishedOpportunityListItem],
      'member-pub-2',
    )
    expect(result?.opportunities).toHaveLength(1)
    expect(result?.opportunities[0]?.id).toBe('opp-pub-1')
    expect(result?.opportunities[0]?.myRequestStatus).toBe('new')
    expect(result?.feedback).toEqual([])
  })

  it('returns empty opportunities when member has none', async () => {
    vi.mocked(resolveInternalIdOrThrow).mockResolvedValue('2')
    vi.mocked(query).mockResolvedValueOnce([memberRow])
    vi.mocked(getProfileForMember).mockResolvedValueOnce(detailProfile)
    vi.mocked(readMemberDetailMatchProfile).mockReturnValue(undefined)
    vi.mocked(listOpportunities).mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      pageSize: 100,
    })
    vi.mocked(buildMemberDetailOpportunityCards).mockResolvedValueOnce([])
    vi.mocked(listFeedbackAboutMember).mockResolvedValueOnce([])

    const result = await getMemberDetailEntry('member-pub-2', viewer, null)

    expect(result?.opportunities).toEqual([])
    expect(result?.feedback).toEqual([])
  })

  it('returns null for inactive members', async () => {
    vi.mocked(resolveInternalIdOrThrow).mockResolvedValueOnce('2')
    vi.mocked(query).mockResolvedValueOnce([{ ...memberRow, is_active: false }])

    await expect(getMemberDetailEntry('member-pub-2', viewer, null)).resolves.toBeNull()
    expect(listOpportunities).not.toHaveBeenCalled()
  })
})
