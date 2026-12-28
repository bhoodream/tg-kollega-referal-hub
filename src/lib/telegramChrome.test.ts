import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  initTelegramChrome,
  openTelegramInvoice,
  openTelegramLink,
  showTelegramConfirm,
  showTelegramPopup,
  triggerHaptic,
} from './telegramChrome'

describe('initTelegramChrome', () => {
  afterEach(() => {
    delete window.Telegram
  })

  it('expands the mini app and disables vertical swipes on supported clients', () => {
    const ready = vi.fn()
    const expand = vi.fn()
    const disableVerticalSwipes = vi.fn()
    const onEvent = vi.fn()

    window.Telegram = {
      WebApp: {
        version: '7.7',
        isVersionAtLeast: (version: string) => version === '7.7',
        ready,
        expand,
        disableVerticalSwipes,
        onEvent,
      },
    } as typeof window.Telegram

    initTelegramChrome()

    expect(ready).toHaveBeenCalled()
    expect(expand).toHaveBeenCalled()
    expect(disableVerticalSwipes).toHaveBeenCalled()
  })

  it('skips disabling vertical swipes on Telegram client 6.0', () => {
    const disableVerticalSwipes = vi.fn()

    window.Telegram = {
      WebApp: {
        version: '6.0',
        isVersionAtLeast: () => false,
        ready: vi.fn(),
        expand: vi.fn(),
        disableVerticalSwipes,
        onEvent: vi.fn(),
      },
    } as typeof window.Telegram

    initTelegramChrome()

    expect(disableVerticalSwipes).not.toHaveBeenCalled()
  })
})

describe('showTelegramConfirm', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete window.Telegram
  })

  it('resolves true when Telegram confirm is accepted', async () => {
    window.Telegram = {
      WebApp: {
        version: '6.2',
        showConfirm: (message: string, callback?: (confirmed: boolean) => void) =>
          callback?.(true),
      },
    } as typeof window.Telegram

    await expect(showTelegramConfirm('Proceed?')).resolves.toBe(true)
  })

  it('resolves false when Telegram confirm is declined', async () => {
    window.Telegram = {
      WebApp: {
        version: '6.2',
        showConfirm: (message: string, callback?: (confirmed: boolean) => void) =>
          callback?.(false),
      },
    } as typeof window.Telegram

    await expect(showTelegramConfirm('Proceed?')).resolves.toBe(false)
  })

  it('falls back to window.confirm when Telegram client is 6.0', async () => {
    const confirmMock = vi.fn().mockReturnValue(true)
    vi.stubGlobal('confirm', confirmMock)

    window.Telegram = {
      WebApp: {
        version: '6.0',
        showConfirm: () => {
          throw new Error('Method showConfirm is not supported in version 6.0')
        },
      },
    } as typeof window.Telegram

    await expect(showTelegramConfirm('Proceed?')).resolves.toBe(true)
    expect(confirmMock).toHaveBeenCalledWith('Proceed?')
  })

  it('falls back to window.confirm when Telegram WebApp is unavailable', async () => {
    const confirmMock = vi.fn().mockReturnValue(true)
    vi.stubGlobal('confirm', confirmMock)

    await expect(showTelegramConfirm('Proceed?')).resolves.toBe(true)
    expect(confirmMock).toHaveBeenCalledWith('Proceed?')
  })
})

describe('showTelegramPopup', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete window.Telegram
  })

  it('uses showAlert on supported clients', () => {
    const showAlert = vi.fn()
    window.Telegram = {
      WebApp: {
        version: '6.2',
        showAlert,
      },
    } as typeof window.Telegram

    showTelegramPopup('Done')
    expect(showAlert).toHaveBeenCalledWith('Done')
  })

  it('falls back to window.alert on Telegram client 6.0', () => {
    const alertMock = vi.fn()
    vi.stubGlobal('alert', alertMock)

    window.Telegram = {
      WebApp: {
        version: '6.0',
        showPopup: () => {
          throw new Error('Method showPopup is not supported in version 6.0')
        },
        showAlert: () => {
          throw new Error('Method showAlert is not supported in version 6.0')
        },
      },
    } as typeof window.Telegram

    showTelegramPopup('Done')
    expect(alertMock).toHaveBeenCalledWith('Done')
  })
})

describe('triggerHaptic', () => {
  afterEach(() => {
    delete window.Telegram
  })

  it('triggers haptic feedback on supported clients', () => {
    const impactOccurred = vi.fn()

    window.Telegram = {
      WebApp: {
        version: '6.1',
        isVersionAtLeast: (version: string) => version === '6.1',
        HapticFeedback: { impactOccurred },
      },
    } as typeof window.Telegram

    triggerHaptic('light')
    expect(impactOccurred).toHaveBeenCalledWith('light')
  })

  it('skips haptic feedback on version 6.0', () => {
    const impactOccurred = vi.fn()

    window.Telegram = {
      WebApp: {
        version: '6.0',
        isVersionAtLeast: () => false,
        HapticFeedback: { impactOccurred },
      },
    } as typeof window.Telegram

    triggerHaptic('light')
    expect(impactOccurred).not.toHaveBeenCalled()
  })
})

describe('openTelegramLink', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    delete window.Telegram
  })

  it('opens link via Telegram WebApp when available', () => {
    const openLink = vi.fn()
    window.Telegram = {
      WebApp: {
        openLink,
      },
    } as typeof window.Telegram

    openTelegramLink('https://example.com/pay')
    expect(openLink).toHaveBeenCalledWith('https://example.com/pay')
  })

  it('falls back to window.open when Telegram openLink is unavailable', () => {
    const openMock = vi.fn()
    vi.stubGlobal('open', openMock)

    openTelegramLink('https://example.com/pay')
    expect(openMock).toHaveBeenCalledWith(
      'https://example.com/pay',
      '_blank',
      'noopener,noreferrer',
    )
  })
})

describe('openTelegramInvoice', () => {
  afterEach(() => {
    delete window.Telegram
  })

  it('resolves paid when Telegram invoice succeeds', async () => {
    window.Telegram = {
      WebApp: {
        openInvoice: (_url: string, callback?: (status: string) => void) => callback?.('paid'),
      },
    } as typeof window.Telegram

    await expect(openTelegramInvoice('https://t.me/$invoice')).resolves.toBe('paid')
  })

  it('resolves failed when openInvoice is unavailable', async () => {
    await expect(openTelegramInvoice('https://t.me/$invoice')).resolves.toBe('failed')
  })
})

describe('bindTelegramBackButton', () => {
  afterEach(() => {
    delete window.Telegram
  })

  it('shows and hides Telegram back button on supported clients', async () => {
    const show = vi.fn()
    const hide = vi.fn()
    const onClick = vi.fn()
    const offClick = vi.fn()
    let clickHandler: (() => void) | undefined

    window.Telegram = {
      WebApp: {
        version: '6.1',
        isVersionAtLeast: (version: string) => version === '6.1',
        BackButton: {
          show,
          hide,
          onClick: (handler: () => void) => {
            onClick(handler)
            clickHandler = handler
          },
          offClick,
        },
      },
    } as typeof window.Telegram

    const { bindTelegramBackButton } = await import('./telegramChrome')
    const cleanup = bindTelegramBackButton(() => undefined)

    expect(show).toHaveBeenCalled()
    clickHandler?.()
    cleanup()
    expect(offClick).toHaveBeenCalled()
    expect(hide).toHaveBeenCalled()
  })

  it('skips Telegram back button on version 6.0', async () => {
    const show = vi.fn()

    window.Telegram = {
      WebApp: {
        version: '6.0',
        isVersionAtLeast: () => false,
        BackButton: {
          show,
          hide: vi.fn(),
          onClick: vi.fn(),
          offClick: vi.fn(),
        },
      },
    } as typeof window.Telegram

    const { bindTelegramBackButton } = await import('./telegramChrome')
    bindTelegramBackButton(() => undefined)

    expect(show).not.toHaveBeenCalled()
  })
})
