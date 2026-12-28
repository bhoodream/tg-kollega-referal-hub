import * as DialogPrimitive from '@radix-ui/react-dialog'
import type React from 'react'

export function AppDialogTitle({ className = '', ...props }: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={`text-lg font-bold text-ink ${className}`.trim()} {...props} />
}
