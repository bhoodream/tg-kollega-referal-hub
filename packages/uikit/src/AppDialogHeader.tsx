import type React from 'react'

export function AppDialogHeader({ className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={`flex items-start justify-between gap-3 border-b border-border pb-3 pr-10 ${className}`.trim()} {...props} />
}
