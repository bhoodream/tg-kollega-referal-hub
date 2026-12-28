import type { RelationRef } from './relationId'
import type {
  ClientMember,
  ClientOpportunity,
  ClientProfile,
  ClientReferralFeedback,
  ClientReferralRequest,
  DictionaryItem,
  TrMember,
  TrOpportunity,
  TrProfile,
  TrReferralFeedback,
  TrReferralRequest,
} from './types'

type PublicIdentifiable = {
  id: string
  public_id: string
}

const isPublicIdentifiableObject = (
  value: unknown,
): value is PublicIdentifiable & Record<string, unknown> =>
  value != null &&
  typeof value === 'object' &&
  'public_id' in value &&
  typeof (value as PublicIdentifiable).public_id === 'string'

const toClientEntity = <T extends PublicIdentifiable & Record<string, unknown>>(
  entity: T,
): Omit<T, 'public_id'> & { id: string } => {
  const { public_id: clientId, ...rest } = entity
  return { ...rest, id: clientId }
}

const serializeDictionary = (item: RelationRef<DictionaryItem>): RelationRef<DictionaryItem> => {
  if (typeof item === 'string' || typeof item === 'number') {
    return String(item)
  }
  return item
}

export const serializeMember = (member: TrMember): ClientMember =>
  toClientEntity(member as PublicIdentifiable & TrMember)

export const serializeSessionMember = serializeMember

export const serializeProfile = (profile: TrProfile): ClientProfile => {
  const clientProfile = toClientEntity(profile as PublicIdentifiable & TrProfile)

  if (isPublicIdentifiableObject(profile.member)) {
    return { ...clientProfile, member: serializeMember(profile.member as TrMember) }
  }

  return clientProfile
}

export const serializeOpportunity = (opportunity: TrOpportunity): ClientOpportunity => {
  const clientOpportunity = toClientEntity(opportunity as PublicIdentifiable & TrOpportunity)

  return {
    ...clientOpportunity,
    company: serializeDictionary(opportunity.company),
    role: opportunity.role ? serializeDictionary(opportunity.role) : opportunity.role,
    grade: opportunity.grade ? serializeDictionary(opportunity.grade) : opportunity.grade,
    location: opportunity.location ? serializeDictionary(opportunity.location) : opportunity.location,
    work_format: opportunity.work_format
      ? serializeDictionary(opportunity.work_format)
      : opportunity.work_format,
    referrer: isPublicIdentifiableObject(opportunity.referrer)
      ? serializeMember(opportunity.referrer as TrMember)
      : opportunity.referrer,
  }
}

export const serializeReferralRequest = (request: TrReferralRequest): ClientReferralRequest => {
  const clientRequest = toClientEntity(request as PublicIdentifiable & TrReferralRequest)

  return {
    ...clientRequest,
    opportunity: isPublicIdentifiableObject(request.opportunity)
      ? serializeOpportunity(request.opportunity as TrOpportunity)
      : request.opportunity,
    candidate: isPublicIdentifiableObject(request.candidate)
      ? serializeMember(request.candidate as TrMember)
      : request.candidate,
    profile: isPublicIdentifiableObject(request.profile)
      ? serializeProfile(request.profile as TrProfile)
      : request.profile,
  }
}

export const serializeReferralFeedback = (feedback: TrReferralFeedback): ClientReferralFeedback => {
  const clientFeedback = toClientEntity(feedback as PublicIdentifiable & TrReferralFeedback)

  return {
    ...clientFeedback,
    request: isPublicIdentifiableObject(feedback.request)
      ? serializeReferralRequest(feedback.request as TrReferralRequest)
      : feedback.request,
    author: isPublicIdentifiableObject(feedback.author)
      ? serializeMember(feedback.author as TrMember)
      : feedback.author,
  }
}

export const serializeOpportunityListItem = <
  T extends TrOpportunity & Record<string, unknown>,
>(
  item: T,
): Omit<T, 'public_id'> & { id: string } => serializeOpportunity(item) as Omit<T, 'public_id'> & { id: string }

export const mapRequestStatusesByOpportunityPublicId = (
  requests: TrReferralRequest[],
): Record<string, TrReferralRequest['status']> => {
  const statuses: Record<string, TrReferralRequest['status']> = {}

  for (const request of requests) {
    const opportunity = request.opportunity
    const publicId = isPublicIdentifiableObject(opportunity) ? opportunity.public_id : null

    if (!publicId || publicId in statuses) {
      continue
    }

    statuses[publicId] = request.status
  }

  return statuses
}
