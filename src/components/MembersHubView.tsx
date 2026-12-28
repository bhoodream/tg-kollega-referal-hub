import React, { useEffect, useMemo } from 'react'
import { mapApiErrorMessage } from '../lib/apiErrorMessages'
import type { MemberDirectoryEntry } from '../lib/types'
import { PAGE_GUTTER } from '../lib/appUiTokens'
import { readMemberListIdentitySignals } from '../lib/memberIdentitySignals'
import {
  readMemberDirectorySubtitle,
  readMemberDirectoryTitle,
} from '../lib/memberDirectoryMeta'
import { sortMembersByPerspective } from '../lib/memberDirectorySort'
import { UI_ERRORS } from '../lib/uiLabels'
import { useAppStackContext } from '../context/AppStackContext'
import type { AppPerspective } from '../hooks/useAppPerspective'
import { useMembersListQuery } from '../hooks/useMembersListQuery'
import { useLocalSwipeList } from '../hooks/useLocalSwipeList'
import { toast } from './AppToaster'
import { AppSection } from './ui/AppSection'
import { AppListRow } from './ui/AppListRow'
import { AppSectionPageControls } from './ui/AppSectionPageControls'
import { AppSwipeCarousel } from './ui/AppSwipeCarousel'
import { EmptyState } from './StatusPanels'
import { LIST_SKELETON_PROFILES } from '../lib/listSkeletonProfiles'
import { SectionListSkeleton } from './skeletons/SectionListSkeleton'
import { MemberAvatar } from './MemberAvatar'
import { MemberIdentityBadges } from './MemberIdentityBadges'

export const MembersHubView: React.FC<{ perspective: AppPerspective }> = ({ perspective }) => {
  const { push } = useAppStackContext()
  const query = useMembersListQuery()

  const sortedItems = useMemo(
    () => sortMembersByPerspective(query.data?.items ?? [], perspective),
    [query.data?.items, perspective],
  )

  useEffect(() => {
    if (query.isError) {
      toast.error(mapApiErrorMessage(query.error, UI_ERRORS.loadMembers))
    }
  }, [query.error, query.isError])

  const list = useLocalSwipeList({
    items: sortedItems,
    isLoading: query.isLoading,
  })

  const openMember = (entry: MemberDirectoryEntry) => {
    push({ id: 'member', memberId: entry.member.id })
  }

  const renderRow = (entry: MemberDirectoryEntry) => {
    const identitySignals = readMemberListIdentitySignals(entry)
    const trailing = (
      <MemberIdentityBadges variant="list" {...identitySignals} />
    )

    return (
      <AppListRow
        key={entry.member.id}
        title={readMemberDirectoryTitle(entry)}
        subtitle={readMemberDirectorySubtitle(entry)}
        leading={<MemberAvatar photoUrl={entry.photoUrl} />}
        trailing={trailing}
        onPress={() => openMember(entry)}
      />
    )
  }

  return (
    <div className={`${PAGE_GUTTER} space-y-5 py-2`}>
      <AppSection
        icon="Users"
        title="Участники"
        action={
          <AppSectionPageControls
            page={list.page}
            pageSize={list.pageSize}
            total={list.total}
            onPageChange={list.setPage}
          />
        }
      >
        <AppSwipeCarousel
          items={list.items}
          page={list.page}
          pageSize={list.pageSize}
          isLoading={list.isLoading}
          onPageChange={list.setPage}
          loadingContent={<SectionListSkeleton {...LIST_SKELETON_PROFILES.members} />}
          emptyContent={<EmptyState message="Пока нет участников" icon="Users" />}
          renderPage={(pageItems) => pageItems.map(renderRow)}
        />
      </AppSection>
    </div>
  )
}
