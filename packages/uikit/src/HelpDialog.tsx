import React from 'react'
import { AppDialog, AppDialogBody, AppDialogContent, AppDialogHeader, AppDialogTitle } from './AppDialog'

type HelpDialogProps = {
  open: boolean
  title: string
  onOpenChange: (open: boolean) => void
  children: React.ReactNode
}

export function HelpDialog({ open, title, onOpenChange, children }: HelpDialogProps) {
  return (
    <AppDialog open={open} onOpenChange={onOpenChange}>
      <AppDialogContent size="lg">
        <AppDialogHeader>
          <AppDialogTitle>{title}</AppDialogTitle>
        </AppDialogHeader>
        <AppDialogBody className="space-y-4 pt-4 text-sm leading-relaxed text-ink-muted">{children}</AppDialogBody>
      </AppDialogContent>
    </AppDialog>
  )
}
