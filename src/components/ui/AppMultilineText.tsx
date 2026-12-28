import React from 'react'

type AppMultilineTextProps = {
  children: string
  className?: string
}

export const AppMultilineText: React.FC<AppMultilineTextProps> = ({
  children,
  className = '',
}) => (
  <p className={`whitespace-pre-wrap break-words ${className}`.trim()}>{children}</p>
)
