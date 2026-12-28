import { render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it } from 'vitest'
import { HubConfigContext } from '../../context/HubConfigContext'
import type { HubPublicConfig } from '../../lib/hubConfig'
import { getDefaultHubPublicPolicies, getDefaultSupportPublicConfig } from '../../lib/hubConfig'
import { APP_FIELD_INVALID_CLASS } from '../../lib/appUiTokens'
import { AppInput } from './AppInput'

const normalConfig: HubPublicConfig = {
  branding: { name: 'Hub', tagline: 't', greeting: 'g' },
  appMode: 'normal',
  readonly: false,
  policies: getDefaultHubPublicPolicies(),
  support: getDefaultSupportPublicConfig(),
}

const renderInput = (props: React.ComponentProps<typeof AppInput>) =>
  render(
    <HubConfigContext.Provider value={normalConfig}>
      <AppInput {...props} />
    </HubConfigContext.Provider>,
  )

describe('AppInput', () => {
  it('renders field error with role alert', () => {
    renderInput({ label: 'Заголовок', error: 'Заполните это поле' })

    expect(screen.getByRole('alert')).toHaveTextContent('Заполните это поле')
  })

  it('sets aria-invalid when error is present', () => {
    renderInput({ label: 'Заголовок', error: 'Заполните это поле' })

    expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true')
  })

  it('adds invalid styling class when error is present', () => {
    renderInput({ label: 'Заголовок', error: 'Заполните это поле' })

    expect(screen.getByRole('textbox')).toHaveClass(APP_FIELD_INVALID_CLASS)
  })

  it('forwards ref to the input element', () => {
    const ref = createRef<HTMLInputElement>()
    renderInput({ label: 'Заголовок', ref })

    expect(ref.current).toBe(screen.getByRole('textbox'))
  })
})
