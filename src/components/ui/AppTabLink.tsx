import React from 'react'
import { navigateToAppRoute } from '../../lib/appNavigation'

type AppTabLinkProps = {
  path: string
  children: React.ReactNode
}

export const AppTabLink: React.FC<AppTabLinkProps> = ({ path, children }) => (
  <a
    href={path}
    className="font-medium text-accent underline underline-offset-2"
    onClick={(event) => {
      event.preventDefault()
      navigateToAppRoute(path)
    }}
  >
    {children}
  </a>
)
