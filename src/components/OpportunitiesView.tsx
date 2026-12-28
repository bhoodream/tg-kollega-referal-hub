import React from 'react'
import type { AppPerspective } from '../hooks/useAppPerspective'
import { OpportunitiesHubView } from './OpportunitiesHubView'

type OpportunitiesViewProps = {
  perspective?: AppPerspective
}

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  perspective = 'candidate',
}) => <OpportunitiesHubView perspective={perspective} />
