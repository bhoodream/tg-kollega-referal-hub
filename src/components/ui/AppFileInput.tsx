import React, { useContext, useId, useRef } from 'react'
import { HubConfigContext } from '../../context/HubConfigContext'
import { APP_SECONDARY_CTA_CLASS } from '../../lib/appUiTokens'
import { AppIcon } from '../icons/AppIcon'

type AppFileInputProps = {
  label: string
  accept?: string
  fileName?: string | null
  onFile: (file: File) => void
  disabled?: boolean
  loading?: boolean
}

export const AppFileInput: React.FC<AppFileInputProps> = ({
  label,
  accept,
  fileName,
  onFile,
  disabled = false,
  loading = false,
}) => {
  const hubConfig = useContext(HubConfigContext)
  const isReadonly = hubConfig?.readonly ?? false
  const isDisabled = disabled || isReadonly || loading
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()

  return (
    <div className="space-y-2 text-sm">
      <span className="block text-ink-muted">{label}</span>
      <button
        type="button"
        disabled={isDisabled}
        aria-busy={loading || undefined}
        onClick={() => inputRef.current?.click()}
        className={`${APP_SECONDARY_CTA_CLASS} w-full justify-center py-3`}
      >
        {loading ? (
          <AppIcon name="Loader2" size="sm" className="animate-spin" />
        ) : (
          <AppIcon name="FileText" size="sm" />
        )}
        <span>{loading ? 'Загрузка…' : fileName ? fileName : 'Выбрать PDF-файл'}</span>
      </button>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={isDisabled}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            onFile(file)
          }
          event.target.value = ''
        }}
      />
    </div>
  )
}
