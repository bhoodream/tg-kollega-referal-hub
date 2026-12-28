import type { VirtualElement } from '@floating-ui/react-dom';

export function getViewportBoundary(): HTMLElement {
  return document.documentElement;
}

export function getElementBoundary(element: HTMLElement): HTMLElement {
  return element;
}

export function rectToVirtualElement(rect: DOMRect | DOMRectReadOnly): VirtualElement {
  return {
    getBoundingClientRect: () => DOMRect.fromRect(rect),
  };
}

export function pointToVirtualElement(x: number, y: number): VirtualElement {
  return {
    getBoundingClientRect: () => ({
      x,
      y,
      width: 0,
      height: 0,
      top: y,
      left: x,
      right: x,
      bottom: y,
    }),
  };
}

export function resolveTooltipReference(
  reference: VirtualElement | HTMLElement | DOMRect | DOMRectReadOnly | null | undefined,
): VirtualElement | HTMLElement | null {
  if (!reference) return null;
  if (reference instanceof HTMLElement) return reference;
  if (typeof DOMRect !== 'undefined' && reference instanceof DOMRect) {
    return rectToVirtualElement(reference);
  }
  if (
    typeof reference === 'object'
    && 'top' in reference
    && 'left' in reference
    && 'width' in reference
    && 'height' in reference
    && !('getBoundingClientRect' in reference)
  ) {
    return rectToVirtualElement(reference);
  }
  return reference as VirtualElement;
}
