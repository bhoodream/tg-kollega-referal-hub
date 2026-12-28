import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HubConfigContext } from '../../context/HubConfigContext'
import type { HubPublicConfig } from '../../lib/hubConfig'
import { getDefaultHubPublicPolicies, getDefaultSupportPublicConfig } from '../../lib/hubConfig'
import { AppButton } from './AppButton'

const normalConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
}

describe('AppButton', () => {
  it('is enabled in normal hub mode', () => {
    render(
      <HubConfigContext.Provider value={normalConfig}>
        <AppButton>Save</AppButton>
      </HubConfigContext.Provider>,
    )

    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('is disabled while loading', () => {
    render(
      <HubConfigContext.Provider value={normalConfig}>
        <AppButton loading>Save</AppButton>
      </HubConfigContext.Provider>,
    )

    const button = screen.getByRole('button', { name: 'Save' })
    expect(button).toBeDisabled()
  })

  it('keeps icon-only actions the same size across semantic variants', () => {
    render(
      <HubConfigContext.Provider value={normalConfig}>
        <AppButton size="icon" variant="secondary" icon="ExternalLink" aria-label="Open" />
        <AppButton size="icon" variant="ghost" icon="Trash2" aria-label="Remove" />
      </HubConfigContext.Provider>,
    )

    const openButton = screen.getByRole('button', { name: 'Open' })
    const removeButton = screen.getByRole('button', { name: 'Remove' })

    expect(openButton).toHaveClass('h-10', 'w-10', 'shrink-0', 'px-0!', 'py-0!')
    expect(removeButton).toHaveClass('h-10', 'w-10', 'shrink-0', 'px-0!', 'py-0!')
  })
})
