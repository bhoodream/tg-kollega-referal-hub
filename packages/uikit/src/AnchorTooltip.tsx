import React, { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { getViewportBoundary } from './tooltipBoundary';
import { TooltipShell } from './TooltipShell';
import {
  buildTooltipPlacement,
  useTooltipPosition,
  type TooltipAlign,
  type TooltipSide,
} from './useTooltipPosition';
import type { TooltipShellVariant } from './TooltipShell';

type TriggerElementProps = {
  onMouseEnter?: (event: React.MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (event: React.MouseEvent<HTMLElement>) => void;
  onFocus?: (event: React.FocusEvent<HTMLElement>) => void;
  onBlur?: (event: React.FocusEvent<HTMLElement>) => void;
  ref?: React.Ref<HTMLElement>;
};

type AnchorTooltipProps = {
  content: React.ReactNode;
  side?: TooltipSide;
  align?: TooltipAlign;
  variant?: TooltipShellVariant;
  className?: string;
  zIndex?: number;
  children: React.ReactElement;
};

function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined>
): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === 'function') {
        ref(node);
      } else {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    }
  };
}

export const AnchorTooltip: React.FC<AnchorTooltipProps> = ({
  content,
  side = 'top',
  align = 'center',
  variant = 'compact',
  className = '',
  zIndex,
  children,
}) => {
  const [open, setOpen] = useState(false);
  const placement = buildTooltipPlacement(side, align);

  const { refs, floatingStyles } = useTooltipPosition({
    open,
    placement,
    strategy: 'fixed',
    boundary: getViewportBoundary(),
  });

  const show = useCallback(() => setOpen(true), []);
  const hide = useCallback(() => setOpen(false), []);

  const child = React.Children.only(children) as React.ReactElement<TriggerElementProps>;
  const trigger = React.cloneElement(child, {
    ref: mergeRefs(
      refs.setReference,
      child.props.ref,
    ),
    onMouseEnter: (event: React.MouseEvent<HTMLElement>) => {
      child.props.onMouseEnter?.(event);
      show();
    },
    onMouseLeave: (event: React.MouseEvent<HTMLElement>) => {
      child.props.onMouseLeave?.(event);
      hide();
    },
    onFocus: (event: React.FocusEvent<HTMLElement>) => {
      child.props.onFocus?.(event);
      show();
    },
    onBlur: (event: React.FocusEvent<HTMLElement>) => {
      child.props.onBlur?.(event);
      hide();
    },
  });

  const tooltipNode = open ? (
    <TooltipShell
      ref={refs.setFloating}
      variant={variant}
      className={className}
      style={floatingStyles}
      zIndex={zIndex}
    >
      {content}
    </TooltipShell>
  ) : null;

  return (
    <>
      {trigger}
      {open && typeof document !== 'undefined'
        ? createPortal(tooltipNode, document.body)
        : null}
    </>
  );
};
