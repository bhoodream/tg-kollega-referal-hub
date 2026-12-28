import { afterEach, describe, expect, it, vi } from 'vitest'
import { attachPortaledElementScroll } from './attachPortaledElementScroll'

function fingerPoint(type: 'touchstart' | 'touchmove', clientY: number): Event {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'touches', { value: [{ clientX: 0, clientY }] })
  Object.defineProperty(event, 'changedTouches', { value: [{ clientX: 0, clientY }] })
  return event
}

describe('attachPortaledElementScroll', () => {
  let element: HTMLDivElement

  afterEach(() => {
    element.remove()
  })

  it('applies wheel delta to scrollTop and stops document listeners', () => {
    element = document.createElement('div')
    Object.defineProperty(element, 'clientHeight', { configurable: true, value: 100 })
    Object.defineProperty(element, 'scrollHeight', { configurable: true, value: 400 })
    element.scrollTop = 0
    document.body.append(element)

    const detach = attachPortaledElementScroll(element)
    const documentHandler = vi.fn()
    document.addEventListener('wheel', documentHandler)

    const event = new WheelEvent('wheel', { deltaY: 48, bubbles: true, cancelable: true })
    element.dispatchEvent(event)

    expect(element.scrollTop).toBe(48)
    expect(event.defaultPrevented).toBe(true)
    expect(documentHandler).not.toHaveBeenCalled()

    document.removeEventListener('wheel', documentHandler)
    detach()
  })

  it('moves scrollTop when a document scroll lock already prevented the finger drag', () => {
    element = document.createElement('div')
    const option = document.createElement('button')
    element.append(option)
    Object.defineProperty(element, 'clientHeight', { configurable: true, value: 100 })
    Object.defineProperty(element, 'scrollHeight', { configurable: true, value: 400 })
    element.scrollTop = 0
    document.body.append(element)

    const lock = (event: Event) => {
      event.preventDefault()
      event.stopPropagation()
    }
    document.addEventListener('touchmove', lock, { capture: true, passive: false })
    const detach = attachPortaledElementScroll(element)

    option.dispatchEvent(fingerPoint('touchstart', 140))
    option.dispatchEvent(fingerPoint('touchmove', 90))
    expect(element.scrollTop).toBe(50)

    detach()
    const reattached = attachPortaledElementScroll(element)
    const move = fingerPoint('touchmove', 60)
    option.dispatchEvent(move)

    expect(move.defaultPrevented).toBe(true)
    expect(element.scrollTop).toBe(80)

    document.removeEventListener('touchmove', lock, { capture: true })
    reattached()
  })

  it('leaves scrollTop unchanged when the finger starts outside the scroller', () => {
    element = document.createElement('div')
    Object.defineProperty(element, 'clientHeight', { configurable: true, value: 100 })
    Object.defineProperty(element, 'scrollHeight', { configurable: true, value: 400 })
    element.scrollTop = 0
    const outside = document.createElement('button')
    document.body.append(element, outside)

    const detach = attachPortaledElementScroll(element)
    outside.dispatchEvent(fingerPoint('touchstart', 140))
    const move = fingerPoint('touchmove', 90)
    outside.dispatchEvent(move)

    expect(element.scrollTop).toBe(0)
    expect(move.defaultPrevented).toBe(false)

    outside.remove()
    detach()
  })

  it('does nothing when content does not overflow', () => {
    element = document.createElement('div')
    Object.defineProperty(element, 'clientHeight', { configurable: true, value: 100 })
    Object.defineProperty(element, 'scrollHeight', { configurable: true, value: 100 })
    element.scrollTop = 0
    document.body.append(element)

    attachPortaledElementScroll(element)
    const event = new WheelEvent('wheel', { deltaY: 48, bubbles: true, cancelable: true })
    element.dispatchEvent(event)

    expect(element.scrollTop).toBe(0)
    expect(event.defaultPrevented).toBe(false)
  })
})
