import { forwardRef } from 'react'
import type { LucideProps } from 'lucide-react'

export const BetaIcon = forwardRef<SVGSVGElement, LucideProps>(
  ({ color = 'currentColor', size = 24, className, ...props }, ref) => (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden={props['aria-hidden']}
      aria-label={props['aria-label']}
    >
      <text
        x="12"
        y="18"
        textAnchor="middle"
        fontSize="18"
        fontWeight="500"
        fill={color}
        fontFamily="ui-serif, Georgia, 'Times New Roman', serif"
      >
        β
      </text>
    </svg>
  ),
)

BetaIcon.displayName = 'Beta'
