import * as DialogPrimitive from '@radix-ui/react-dialog'
import React, { useContext, useEffect } from 'react'
import { DialogDescriptionPresenceContext } from './dialogDescriptionPresence'

export function AppDialogDescription({
  className = '',
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>) {
  const presence = useContext(DialogDescriptionPresenceContext)
  useEffect(() => presence?.register(), [presence])

  return <DialogPrimitive.Description className={`text-sm leading-relaxed text-ink-muted ${className}`.trim()} {...props} />
}
