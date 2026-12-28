import React from 'react'

type AppPolicyHintProps = {
  children: React.ReactNode
}

export const AppPolicyHint: React.FC<AppPolicyHintProps> = ({ children }) => (
  <p className="text-sm leading-snug text-ink-muted">{children}</p>
)
