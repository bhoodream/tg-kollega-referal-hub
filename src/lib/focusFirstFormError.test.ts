import { describe, expect, it, vi } from 'vitest'
import { APP_FIELD_ROOT_ATTR } from './appUiTokens'
import { focusFirstFormError } from './focusFirstFormError'

describe('focusFirstFormError', () => {
  it('scrolls the field root into view without animation and keeps focus', () => {
    const root = document.createElement('div')
    root.setAttribute(APP_FIELD_ROOT_ATTR, '')
    const input = document.createElement('input')
    root.appendChild(input)
    document.body.appendChild(root)

    const scrollIntoView = vi.spyOn(root, 'scrollIntoView')
    const focus = vi.spyOn(input, 'focus')
    vi.spyOn(document, 'activeElement', 'get').mockReturnValue(input)

    focusFirstFormError()

    expect(scrollIntoView).toHaveBeenCalledWith({
      behavior: 'auto',
      block: 'center',
      inline: 'nearest',
    })
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })

    root.remove()
  })
})
