import { describe, expect, it } from 'vitest'
import type { TrMember, TrOpportunity, TrReferralFeedback, TrReferralRequest } from './types'
import {
  serializeMember,
  serializeOpportunity,
  serializeReferralFeedback,
  serializeReferralRequest,
  serializeSessionMember,
} from './serializeClientEntity'

const member: TrMember = {
  id: '1',
  public_id: 'member-uuid',
  telegram_id: 100,
  display_name: 'Referrer',
  role: 'referrer',
  is_active: true,
}

describe('serializeMember', () => {
  it('exposes public_id as id and omits internal id and public_id field', () => {
    expect(serializeMember(member)).toEqual({
      telegram_id: 100,
      display_name: 'Referrer',
      role: 'referrer',
      is_active: true,
      id: 'member-uuid',
    })
  })
})

describe('serializeOpportunity', () => {
  it('serializes nested referrer and strips internal ids', () => {
    const opportunity: TrOpportunity = {
      id: '10',
      public_id: 'opp-uuid',
      title: 'Backend',
      status: 'published',
      company: { id: '7', name: 'Acme' },
      referrer: member,
    }

    expect(serializeOpportunity(opportunity)).toEqual({
      id: 'opp-uuid',
      title: 'Backend',
      status: 'published',
      company: { id: '7', name: 'Acme' },
      referrer: {
        id: 'member-uuid',
        telegram_id: 100,
        display_name: 'Referrer',
        role: 'referrer',
        is_active: true,
      },
    })
  })

  it('serializes referrer from Directus partial fields using public_id as client id', () => {
    const opportunity: TrOpportunity = {
      id: '10',
      public_id: 'opp-uuid',
      title: 'Backend',
      status: 'published',
      company: { id: '7', name: 'Acme' },
      referrer: {
        id: '1',
        public_id: 'member-uuid',
        display_name: 'Referrer',
        telegram_username: 'referrer',
      } as TrMember,
    }

    expect(serializeOpportunity(opportunity).referrer).toMatchObject({
      id: 'member-uuid',
      display_name: 'Referrer',
      telegram_username: 'referrer',
    })
  })
})

describe('serializeReferralRequest', () => {
  it('serializes nested opportunity, candidate and profile ids', () => {
    const request: TrReferralRequest = {
      id: '5',
      public_id: 'req-uuid',
      status: 'new',
      opportunity: {
        id: '10',
        public_id: 'opp-uuid',
        title: 'Backend',
        status: 'published',
        company: '7',
        referrer: member,
      },
      candidate: {
        id: '3',
        public_id: 'candidate-uuid',
        telegram_id: 300,
        display_name: 'Candidate',
        role: 'candidate',
      },
      profile: {
        id: '8',
        public_id: 'profile-uuid',
        member: '3',
        headline: 'Go dev',
      },
    }

    expect(serializeReferralRequest(request)).toMatchObject({
      id: 'req-uuid',
      status: 'new',
      opportunity: { id: 'opp-uuid', title: 'Backend' },
      candidate: { id: 'candidate-uuid', display_name: 'Candidate' },
      profile: { id: 'profile-uuid', headline: 'Go dev' },
    })
  })
})

describe('serializeReferralFeedback', () => {
  it('serializes nested request graph', () => {
    const feedback: TrReferralFeedback = {
      id: '99',
      public_id: 'fb-uuid',
      request: {
        id: '5',
        public_id: 'req-uuid',
        status: 'completed',
        opportunity: {
          id: '10',
          public_id: 'opp-uuid',
          title: 'Backend',
          status: 'published',
          company: '7',
          referrer: member,
        },
        candidate: member,
        profile: '8',
      },
      author: member,
      author_side: 'referrer',
      rating: 5,
      text: 'Great',
      would_recommend: true,
    }

    expect(serializeReferralFeedback(feedback)).toMatchObject({
      id: 'fb-uuid',
      author: { id: 'member-uuid' },
      request: { id: 'req-uuid', status: 'completed' },
    })
  })
})

describe('serializeSessionMember', () => {
  it('delegates to serializeMember', () => {
    expect(serializeSessionMember(member).id).toBe('member-uuid')
  })
})
