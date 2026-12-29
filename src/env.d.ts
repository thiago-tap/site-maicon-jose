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

interface YTPlayerBanner {
  unloadModule(modulo: string): void
  setOption(modulo: string, opcao: string, valor: Record<string, never>): void
  destroy(): void
}

interface Window {
  dataLayer?: unknown[]
  gtag?: (...args: unknown[]) => void
  YT?: {
    Player: new (
      elemento: HTMLIFrameElement,
      opcoes: {
        events?: {
          onReady?: (evento: { target: YTPlayerBanner }) => void
          onStateChange?: (evento: { data: number; target: YTPlayerBanner }) => void
        }
      },
    ) => YTPlayerBanner
    PlayerState: { PLAYING: number }
  }
  onYouTubeIframeAPIReady?: () => void
}
