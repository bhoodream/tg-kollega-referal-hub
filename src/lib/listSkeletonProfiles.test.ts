import { describe, expect, it } from 'vitest'
import { hubBootSkeletonProfile, LIST_SKELETON_PROFILES } from './listSkeletonProfiles'

describe('listSkeletonProfiles', () => {
  it('uses the same profile for members boot and members hub list', () => {
    expect(hubBootSkeletonProfile('members')).toEqual(LIST_SKELETON_PROFILES.members)
  })

  it('uses the same profile for opportunities boot and opportunities hub list', () => {
    expect(hubBootSkeletonProfile('opportunities')).toEqual(LIST_SKELETON_PROFILES.opportunities)
  })

  it('uses menu skeleton profile for home boot', () => {
    expect(hubBootSkeletonProfile('home')).toEqual(LIST_SKELETON_PROFILES.homeHubMenu)
  })
})
