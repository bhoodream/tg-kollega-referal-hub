import React, { useState } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { createAppQueryClient } from '../lib/queryClient'

type QueryProviderProps = {
  children: React.ReactNode
}

export const QueryProvider: React.FC<QueryProviderProps> = ({ children }) => {
  const [queryClient] = useState(() => createAppQueryClient())

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
