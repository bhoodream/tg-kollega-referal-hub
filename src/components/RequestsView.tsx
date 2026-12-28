import React from 'react'
import type { AppPerspective } from '../hooks/useAppPerspective'
import { RequestsHubView } from './RequestsHubView'

type RequestsViewProps = {
  perspective?: AppPerspective
}

export const RequestsView: React.FC<RequestsViewProps> = ({ perspective = 'candidate' }) => (
  <RequestsHubView perspective={perspective} />
)
