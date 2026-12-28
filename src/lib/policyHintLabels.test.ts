import { describe, expect, it } from 'vitest'
import type { HubPublicPolicies } from './hubConfig'
import {
  confirmDeleteOpportunity,
  confirmPublishOpportunity,
  confirmReferralRequest,
  confirmRoleChange,
  confirmTerminalRequestStatus,
  confirmWithdrawReferralRequest,
  dictionaryCreateHint,
  dictionaryCreateHintForType,
  feedbackTextHint,
  publishOpportunityHint,
  referralProfileRequiredHint,
  referralRequestHint,
  sentReferralRequestHintLead,
  requestStatusChangeHint,
  roleChangeHint,
} from './policyHintLabels'

const policies: HubPublicPolicies = {
  content: {
    title: 120,
    referralBonus: 200,
    interviewNotes: 5000,
    url: 2048,
    requestMessage: 500,
    feedbackText: 2000,
    headline: 200,
    dictionaryName: 100,
    skillsCount: 15,
    experienceYearsMax: 50,
  },
  quotas: {
    maxPublishedOpportunities: 10,
    maxOpportunitiesPerDay: 3,
    maxReferralRequestsPerDay: 5,
    maxActiveReferralRequests: 15,
    maxDictionaryCreatesPerDay: 10,
    maxRoleChangesPerDay: 1,
    opportunityDedupDays: 7,
  },
}

describe('policyHintLabels', () => {
  it('includes quota numbers in role change hint', () => {
    expect(roleChangeHint(policies)).toContain('1 раза в сутки')
  })

  it('includes quota numbers in publish opportunity hint', () => {
    const hint = publishOpportunityHint(policies)
    expect(hint).toContain('3 публикаций')
    expect(hint).toContain('10 активных')
    expect(hint).toContain('7 дней')
  })

  it('includes quota numbers in referral request hint', () => {
    const hint = referralRequestHint(policies)
    expect(hint).toContain('5 заявок')
    expect(hint).toContain('15 активных')
  })

  it('explains profile prerequisite for referral requests', () => {
    expect(referralProfileRequiredHint()).toContain('Профиль')
  })

  it('leads to requests tab for sent referral hint', () => {
    expect(sentReferralRequestHintLead()).toContain('Заявка уже отправлена')
  })

  it('includes dictionary create limit per entity', () => {
    expect(dictionaryCreateHint(policies, 'компании')).toBe(
      'Новые компании — до 10 в сутки на весь хаб.',
    )
    expect(dictionaryCreateHint(policies, 'скиллы')).toBe(
      'Новые скиллы — до 10 в сутки на весь хаб.',
    )
    expect(dictionaryCreateHintForType(policies, 'companies')).toContain('компании')
    expect(dictionaryCreateHintForType(policies, 'skills')).toContain('скиллы')
  })

  it('includes feedback text limit', () => {
    expect(feedbackTextHint(policies)).toContain('2000 символов')
  })

  it('describes terminal request statuses', () => {
    expect(requestStatusChangeHint()).toContain('финальные')
  })

  it('provides confirm messages', () => {
    expect(confirmRoleChange(policies)).toContain('1 раза в сутки')
    expect(confirmPublishOpportunity(policies)).toContain('3')
    expect(confirmDeleteOpportunity('Backend Go')).toContain('Backend Go')
    expect(confirmReferralRequest(policies)).toContain('5')
    expect(confirmTerminalRequestStatus('rejected')).toContain('Отклонена')
    expect(confirmTerminalRequestStatus('completed')).toContain('Завершена')
    expect(confirmWithdrawReferralRequest()).toContain('Отозвать')
  })
})
