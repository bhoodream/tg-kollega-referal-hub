import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { HubConfigContext } from '../context/HubConfigContext'
import {
  getDefaultHubPublicPolicies,
  getDefaultSupportPublicConfig,
  type HubPublicConfig,
} from '../lib/hubConfig'
import { ProfileScreen } from './ProfileScreen'

const queryState = vi.hoisted(() => ({
  data: undefined as { id: string; headline: string } | undefined,
  isLoading: false,
  isError: false,
  error: new Error('network') as Error | null,
  refetch: vi.fn(),
}))

const saveMutateAsync = vi.hoisted(() => vi.fn())

vi.mock('../hooks/useProfileQuery', () => ({
  useProfileQuery: () => queryState,
}))

vi.mock('../hooks/useProfileMutation', () => ({
  useProfileMutations: () => ({
    saveMutation: {
      isPending: false,
      mutateAsync: saveMutateAsync,
    },
  }),
}))

vi.mock('../context/AppStackContext', () => ({
  useAppStackContext: () => ({ pop: vi.fn() }),
}))

vi.mock('../context/AppSessionContext', () => ({
  useAppSession: () => ({
    session: {
      member: {
        id: 'member-1',
        telegram_id: 1,
        display_name: 'Ada',
        role: 'candidate',
      },
      profile: null,
    },
    refresh: vi.fn(),
  }),
}))

vi.mock('./AppToaster', () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}))

vi.mock('./ProfileThemeSettings', () => ({
  ProfileThemeSettings: () => null,
}))

vi.mock('./DictionarySelect', () => ({
  DictionarySelect: () => null,
}))

vi.mock('./MultiDictionarySelect', () => ({
  MultiDictionarySelect: () => null,
}))

const hubConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
}

describe('ProfileScreen', () => {
  it('shows a retryable error and hides save when profile load fails without cache', () => {
    queryState.data = undefined
    queryState.isLoading = false
    queryState.isError = true
    queryState.error = new Error('network')

    render(
      <HubConfigContext.Provider value={hubConfig}>
        <ProfileScreen />
      </HubConfigContext.Provider>,
    )

    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Сохранить' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Добавить данные для отклика' })).toBeNull()
    expect(screen.queryByLabelText('Заголовок профиля')).toBeNull()
    expect(saveMutateAsync).not.toHaveBeenCalled()
  })

  it('shows a cv url hint with https and allowed hosts under the resume field', () => {
    queryState.data = {
      id: 'profile-1',
      member: 'member-1',
      headline: 'Backend dev',
      role: { id: 'role-1', name: 'Backend' },
    } as never
    queryState.isLoading = false
    queryState.isError = false
    queryState.error = null

    render(
      <HubConfigContext.Provider value={hubConfig}>
        <ProfileScreen />
      </HubConfigContext.Provider>,
    )

    const hint = screen.getByText(/Ссылка на резюме должна начинаться с https/)
    expect(hint.textContent).toContain('hh.ru')
    expect(hint.textContent).toContain('настроенного администратором')
  })
})
