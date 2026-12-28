import type { VirtualElement } from '@floating-ui/react-dom';
import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  getViewportBoundary,
  resolveTooltipReference,
} from './tooltipBoundary';
import { TOOLTIP_Z_INDEX_FLOATING } from './tooltipStyles';
import { TooltipShell, type TooltipShellVariant } from './TooltipShell';
import { useTooltipPosition } from './useTooltipPosition';

type FloatingTooltipProps = {
  open: boolean;
  reference: VirtualElement | HTMLElement | DOMRect | DOMRectReadOnly | null;
  boundary?: HTMLElement | null;
  portal?: boolean;
  strategy?: 'fixed' | 'absolute';
  variant?: TooltipShellVariant;
  className?: string;
  zIndex?: number;
  offsetPx?: number;
  children: React.ReactNode;
};

export const FloatingTooltip = React.forwardRef<HTMLDivElement, FloatingTooltipProps>(
  function FloatingTooltip(
    {
      open,
      reference,
      boundary = null,
      portal = true,
      strategy = 'fixed',
      variant = 'rich',
      className = '',
      zIndex = TOOLTIP_Z_INDEX_FLOATING,
      offsetPx,
      children,
    },
    forwardedRef,
  ) {
    const resolvedReference = useMemo(
      () => resolveTooltipReference(reference),
      [reference],
    );

    const resolvedBoundary = boundary ?? getViewportBoundary();

    const { refs, floatingStyles, update } = useTooltipPosition({
      open,
      strategy,
      boundary: resolvedBoundary,
      offsetPx,
    });

    useEffect(() => {
      if (!resolvedReference) return;
      refs.setReference(resolvedReference);
    }, [refs, resolvedReference]);

    useEffect(() => {
      if (!open) return;
      void update();
    }, [open, update, resolvedReference, resolvedBoundary]);

    useEffect(() => {
      if (!open || !resolvedReference) return undefined;

      const handleReposition = () => {
        void update();
      };

      window.addEventListener('scroll', handleReposition, true);
      window.addEventListener('resize', handleReposition);

      return () => {
        window.removeEventListener('scroll', handleReposition, true);
        window.removeEventListener('resize', handleReposition);
      };
    }, [open, resolvedReference, update]);

    if (!open) return null;

    const tooltipNode = (
      <TooltipShell
        ref={(node) => {
          refs.setFloating(node);
          if (typeof forwardedRef === 'function') {
            forwardedRef(node);
          } else if (forwardedRef) {
            forwardedRef.current = node;
          }
        }}
        variant={variant}
        className={className}
        style={floatingStyles}
        zIndex={zIndex}
      >
        {children}
      </TooltipShell>
    );

    if (portal && typeof document !== 'undefined') {
      return createPortal(tooltipNode, document.body);
    }

    return tooltipNode;
  },
);
