/**
 * Lets a body-portaled scroll container keep wheel/touch scroll while a parent
 * Radix Dialog RemoveScroll would otherwise preventDefault on document.
 * Touch is listened on document capture: RemoveScroll can preventDefault there
 * before an element listener runs, and the finger drag must still move scrollTop.
 */
export function attachPortaledElementScroll(element: HTMLElement): () => void {
  const onWheel = (event: WheelEvent) => {
    const maxScroll = element.scrollHeight - element.clientHeight
    if (maxScroll <= 0) {
      return
    }

    const delta =
      event.deltaMode === 1
        ? event.deltaY * 16
        : event.deltaMode === 2
          ? event.deltaY * element.clientHeight
          : event.deltaY

    const previous = element.scrollTop
    const next = Math.min(maxScroll, Math.max(0, previous + delta))
    if (next === previous) {
      return
    }

    element.scrollTop = next
    event.preventDefault()
    event.stopPropagation()
  }

  const onTouchStart = (event: Event) => {
    if (!eventHitsElement(event, element)) {
      return
    }
    const clientY = touchClientY(event)
    if (clientY === null) {
      return
    }
    rememberTouchY(element, clientY)
  }

  const onTouchMove = (event: Event) => {
    if (!eventHitsElement(event, element)) {
      return
    }

    const maxScroll = element.scrollHeight - element.clientHeight
    if (maxScroll <= 0) {
      return
    }

    const clientY = touchClientY(event)
    if (clientY === null) {
      return
    }
    const deltaY = rememberedTouchY(element) - clientY
    rememberTouchY(element, clientY)

    const previous = element.scrollTop
    const next = Math.min(maxScroll, Math.max(0, previous + deltaY))
    if (next === previous) {
      return
    }

    element.scrollTop = next
    if (event.cancelable) {
      event.preventDefault()
    }
    event.stopPropagation()
  }

  element.addEventListener('wheel', onWheel, { passive: false, capture: true })
  document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true })
  document.addEventListener('touchmove', onTouchMove, { passive: false, capture: true })

  return () => {
    element.removeEventListener('wheel', onWheel, true)
    document.removeEventListener('touchstart', onTouchStart, true)
    document.removeEventListener('touchmove', onTouchMove, true)
  }
}

const lastTouchClientY = new WeakMap<HTMLElement, number>()

function rememberTouchY(element: HTMLElement, clientY: number) {
  lastTouchClientY.set(element, clientY)
}

function rememberedTouchY(element: HTMLElement): number {
  return lastTouchClientY.get(element) ?? 0
}

function eventHitsElement(event: Event, element: HTMLElement): boolean {
  return event.target instanceof Node && element.contains(event.target)
}

function touchClientY(event: Event): number | null {
  const touchEvent = event as TouchEvent
  const point = touchEvent.touches?.[0] ?? touchEvent.changedTouches?.[0]
  return point ? point.clientY : null
}
