import type React from 'react'

export function AppDialogFooter({ className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`flex items-center justify-between gap-2 border-t border-border pt-3 ${className}`.trim()} {...props} />
}
