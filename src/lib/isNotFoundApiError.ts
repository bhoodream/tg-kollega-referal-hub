import { ApiClientError } from './apiClient'

export const isNotFoundApiError = (error: unknown): boolean => {
  if (error instanceof ApiClientError) {
    return error.status === 404
  }

  return error instanceof Error && error.message === 'Not found'
}
