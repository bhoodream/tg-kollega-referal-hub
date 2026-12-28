import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DEFAULT_PAGE_SIZE } from '../../lib/listPagination'
import { APP_CARD_CLASS, APP_LIST_ROW_CLASS } from '../../lib/appUiTokens'
import { ListRowSkeleton } from './ListRowSkeleton'
import { MemberDetailSkeleton } from './MemberDetailSkeleton'
import { SectionListSkeleton } from './SectionListSkeleton'

describe('ListRowSkeleton', () => {
  it('renders avatar, text, and trailing placeholders', () => {
    const { container } = render(<ListRowSkeleton />)
    const rowClass = APP_LIST_ROW_CLASS.split(' ')[0]

    expect(container.getElementsByClassName(rowClass)).toHaveLength(1)
    expect(container.querySelectorAll('[aria-hidden] .animate-pulse, [aria-hidden].animate-pulse')).toBeTruthy()
  })

  it('renders star trailing variant', () => {
    const { container } = render(<ListRowSkeleton trailing="stars" />)

    expect(container.querySelectorAll('.rounded-full').length).toBeGreaterThanOrEqual(6)
  })

  it('renders single badge trailing by default', () => {
    const { container } = render(<ListRowSkeleton />)

    expect(container.querySelectorAll('.h-6.w-6.rounded-full').length).toBe(1)
  })

  it('renders multiple badge trailing placeholders', () => {
    const { container } = render(<ListRowSkeleton badgeCount={3} />)

    expect(container.querySelectorAll('.h-6.w-6.rounded-full').length).toBe(3)
  })
})

describe('SectionListSkeleton', () => {
  it('renders one skeleton row per page by default', () => {
    const { container } = render(<SectionListSkeleton />)
    const rowClass = APP_LIST_ROW_CLASS.split(' ')[0]

    expect(container.querySelector('.app-swipe-pagination__page')).toBeTruthy()
    expect(container.getElementsByClassName(rowClass)).toHaveLength(DEFAULT_PAGE_SIZE)
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy()
  })
})

describe('MemberDetailSkeleton', () => {
  it('renders two cards, profile title, and six detail fields', () => {
    const { container } = render(<MemberDetailSkeleton />)
    const cardClass = APP_CARD_CLASS.split(' ')[0]

    expect(container.getElementsByClassName(cardClass)).toHaveLength(2)
    expect(container.querySelector('[aria-busy="true"]')).toBeTruthy()
    expect(container.querySelector('.h-5.w-24')).toBeTruthy()
    expect(container.querySelectorAll('.space-y-3 > div[aria-hidden]').length).toBeGreaterThanOrEqual(6)
  })
})
