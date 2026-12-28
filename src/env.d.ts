/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_DEV_TELEGRAM_INIT_DATA?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
