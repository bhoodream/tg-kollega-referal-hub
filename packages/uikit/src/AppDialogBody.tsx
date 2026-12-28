import type React from 'react'

export function AppDialogBody({
  className = '',
  scrollable = true,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { scrollable?: boolean }) {
  return (
    <div
      className={`min-h-0 flex-1 pr-1 ${scrollable ? 'overflow-y-auto' : 'flex flex-col overflow-hidden'} ${className}`.trim()}
      {...props}
    />
  )
}
