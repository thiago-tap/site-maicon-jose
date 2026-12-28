/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly SITE_VITRINE_URL: string
  readonly SITE_TENANT: string
  readonly SITE_PUBLIC_URL: string
  readonly SITE_BUILD_DATE: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

interface Window {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
}
