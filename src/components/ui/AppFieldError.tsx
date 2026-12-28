import React, { useId } from 'react'

type AppFieldErrorProps = {
  error?: string
  id?: string
}

export const AppFieldError: React.FC<AppFieldErrorProps> = ({ error, id }) => {
  const generatedId = useId()
  const errorId = id ?? generatedId

  if (!error) {
    return null
  }

  return (
    <p id={errorId} role="alert" className="mt-1 text-sm text-danger">
      {error}
    </p>
  )
}

export const resolveFieldErrorId = (inputId: string | undefined): string | undefined =>
  inputId ? `${inputId}-error` : undefined
