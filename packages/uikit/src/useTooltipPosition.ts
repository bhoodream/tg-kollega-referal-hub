import {
  autoUpdate,
  flip,
  offset,
  shift,
  size,
  useFloating,
  type Placement,
  type Rect,
  type UseFloatingOptions,
} from '@floating-ui/react-dom';
import { useMemo } from 'react';
import { getViewportBoundary } from './tooltipBoundary';
import { TOOLTIP_DEFAULT_PADDING } from './tooltipStyles';

export type TooltipSide = 'top' | 'bottom' | 'left' | 'right';
export type TooltipAlign = 'start' | 'center' | 'end';

export function buildTooltipPlacement(side: TooltipSide, align: TooltipAlign): Placement {
  if (align === 'center') return side;
  return `${side}-${align}` as Placement;
}

/**
 * Anything floating-ui can use as a boundary: an element or a virtual rect. A virtual
 * rect is how a fixed-strategy panel is told to stay inside the visible area.
 */
export type TooltipBoundary = Element | Rect

type UseTooltipPositionOptions = {
  open?: boolean;
  placement?: Placement;
  boundary?: TooltipBoundary | null;
  strategy?: 'fixed' | 'absolute';
  offsetPx?: number;
  whileElementsMounted?: UseFloatingOptions['whileElementsMounted'];
};

export function useTooltipPosition({
  open = true,
  placement = 'top',
  boundary = null,
  strategy = 'fixed',
  offsetPx = TOOLTIP_DEFAULT_PADDING,
  whileElementsMounted = autoUpdate,
}: UseTooltipPositionOptions = {}) {
  const resolvedBoundary = boundary ?? getViewportBoundary();

  const middleware = useMemo(
    () => [
      offset(offsetPx),
      flip({
        boundary: resolvedBoundary,
        fallbackPlacements: ['top', 'bottom', 'left', 'right'],
      }),
      shift({
        boundary: resolvedBoundary,
        padding: TOOLTIP_DEFAULT_PADDING,
      }),
      size({
        boundary: resolvedBoundary,
        padding: TOOLTIP_DEFAULT_PADDING,
        apply({ availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            maxHeight: availableHeight > 0 ? `${availableHeight}px` : '',
          });
        },
      }),
    ],
    [offsetPx, resolvedBoundary],
  );

  return useFloating({
    open,
    placement,
    strategy,
    middleware,
    whileElementsMounted: open ? whileElementsMounted : undefined,
  });
}
