import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AppToaster, toast } from './AppToaster'

async function showToastAndFindToaster(): Promise<HTMLElement> {
  act(() => {
    toast('Готово')
  })
  return waitFor(() => {
    const element = document.querySelector<HTMLElement>('[data-sonner-toaster]')
    if (!element) throw new Error('toaster is not rendered')
    return element
  })
}

describe('AppToaster (telegram)', () => {
  afterEach(() => {
    act(() => {
      toast.dismiss()
    })
    cleanup()
    delete document.documentElement.dataset.theme
  })

  it('keeps toasts below the Telegram header via the safe-area offset', async () => {
    render(<AppToaster />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.style.getPropertyValue('--offset-top')).toBe(
      'max(3.5rem, calc(env(safe-area-inset-top) + 0.75rem))',
    )
  })

  it('maps toast colours onto the miniapp toast tokens', async () => {
    render(<AppToaster />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.style.getPropertyValue('--normal-bg')).toBe('var(--color-toast-bg)')
    expect(toaster.style.getPropertyValue('--success-text')).toBe('var(--color-toast-success-text)')
    expect(toaster.style.getPropertyValue('--error-border')).toBe('var(--color-toast-error-border)')
  })

  it('follows the miniapp light/dark theme', async () => {
    document.documentElement.dataset.theme = 'dark'
    render(<AppToaster />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.getAttribute('data-sonner-theme')).toBe('dark')
  })

  it('shows the compact blurred toast card', async () => {
    render(<AppToaster />)
    await showToastAndFindToaster()

    await waitFor(() => {
      expect(document.querySelector('[data-sonner-toast]')?.classList.contains('backdrop-blur-md')).toBe(true)
    })
  })
})
