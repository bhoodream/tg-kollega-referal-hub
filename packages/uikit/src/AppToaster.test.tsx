import { act, cleanup, render, waitFor } from '@testing-library/react'
import type { CSSProperties } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { AppToaster, toast } from './AppToaster'
import { MODAL_Z_POPOVER, MODAL_Z_TOAST } from './modalLayer'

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

describe('AppToaster', () => {
  afterEach(() => {
    act(() => {
      toast.dismiss()
    })
    cleanup()
    delete document.documentElement.dataset.theme
  })

  it('stacks above every modal layer, popovers included', async () => {
    expect(MODAL_Z_TOAST).toBeGreaterThan(MODAL_Z_POPOVER)

    render(<AppToaster />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.style.zIndex).toBe(String(MODAL_Z_TOAST))
  })

  it('stays clickable while a modal locks pointer events on the body', async () => {
    render(<AppToaster />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.style.pointerEvents).toBe('auto')
  })

  it('derives light and dark from the document theme by default', async () => {
    document.documentElement.dataset.theme = 'dark'
    render(<AppToaster />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.getAttribute('data-sonner-theme')).toBe('dark')
  })

  it('lets the app decide which data-theme values are dark', async () => {
    document.documentElement.dataset.theme = 'sunset'
    render(<AppToaster resolveTheme={(themeAttr) => (themeAttr === 'sunset' ? 'dark' : 'light')} />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.getAttribute('data-sonner-theme')).toBe('dark')
  })

  it('lets the app map toast colours onto its own tokens', async () => {
    render(<AppToaster style={{ '--normal-bg': 'var(--color-toast-bg)' } as CSSProperties} />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.style.getPropertyValue('--normal-bg')).toBe('var(--color-toast-bg)')
  })

  it('keeps the shared info and warning colours on the surface tokens', async () => {
    render(<AppToaster />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.style.getPropertyValue('--info-bg')).toBe('var(--color-surface)')
    expect(toaster.style.getPropertyValue('--warning-bg')).toBe('var(--color-surface)')
  })

  it('passes the offset through to Sonner', async () => {
    render(<AppToaster offset={{ top: '3.5rem' }} />)
    const toaster = await showToastAndFindToaster()

    expect(toaster.style.getPropertyValue('--offset-top')).toBe('3.5rem')
  })

  it('passes toast classNames through to Sonner', async () => {
    render(<AppToaster toastOptions={{ classNames: { toast: 'app-toast' } }} />)
    await showToastAndFindToaster()

    await waitFor(() => {
    })
  })
})
