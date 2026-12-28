import type { TrMember, TrProfile } from './types'

export const redactAnonymousProfile = (profile: TrProfile): TrProfile => {
  if (!profile.is_anonymous) {
    return profile
  }

  const member =
    typeof profile.member === 'object' && profile.member !== null
      ? {
          ...profile.member,
          telegram_username: null,
        }
      : profile.member

  return {
    ...profile,
    member,
    company: null,
    cv_url: null,
    profile_url: null,
  }
}

export const redactAnonymousProfileInRequest = <T extends { profile?: TrProfile | string | null }>(
  request: T,
): T => {
  if (!request.profile || typeof request.profile !== 'object') {
    return request
  }

  return {
    ...request,
    profile: redactAnonymousProfile(request.profile),
  }
}

export const redactAnonymousRequest = <
  T extends {
    profile?: TrProfile | string | null
    candidate?: TrMember | string | null
  },
>(
  request: T,
): T => {
  const withProfile = redactAnonymousProfileInRequest(request)
  if (!withProfile.profile || typeof withProfile.profile !== 'object' || !withProfile.profile.is_anonymous) {
    return withProfile
  }

  if (!withProfile.candidate || typeof withProfile.candidate !== 'object') {
    return withProfile
  }

  return {
    ...withProfile,
    candidate: {
      ...withProfile.candidate,
      display_name: 'Участник',
      telegram_username: null,
      photo_url: null,
    },
  }
}
