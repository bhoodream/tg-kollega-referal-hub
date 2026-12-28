import React from 'react';
import {
  TOOLTIP_SHELL_COMPACT_CLASS,
  TOOLTIP_SHELL_RICH_CLASS,
  TOOLTIP_SHELL_SCENE_CLASS,
  TOOLTIP_Z_INDEX_DEFAULT,
} from './tooltipStyles';

export type TooltipShellVariant = 'compact' | 'rich' | 'scene';

const VARIANT_CLASS: Record<TooltipShellVariant, string> = {
  compact: TOOLTIP_SHELL_COMPACT_CLASS,
  rich: TOOLTIP_SHELL_RICH_CLASS,
  scene: TOOLTIP_SHELL_SCENE_CLASS,
};

type TooltipShellProps = {
  variant?: TooltipShellVariant;
  className?: string;
  style?: React.CSSProperties;
  zIndex?: number;
  role?: React.AriaRole;
  children: React.ReactNode;
};

export const TooltipShell = React.forwardRef<HTMLDivElement, TooltipShellProps>(
  function TooltipShell(
    {
      variant = 'rich',
      className = '',
      style,
      zIndex = TOOLTIP_Z_INDEX_DEFAULT,
      role = 'tooltip',
      children,
    },
    ref,
  ) {
    return (
      <div
        ref={ref}
        role={role}
        className={`${VARIANT_CLASS[variant]} ${className}`.trim()}
        style={{ ...style, zIndex }}
      >
        {children}
      </div>
    );
  },
);
