// @ts-check
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'

/**
 * Template de site personalizado (Git).
 * Build (Actions): PAYLOAD_URL + SITE_TENANT → grava URL da vitrine.
 * Runtime: Worker busca textos/preços ao vivo; layout você edita neste repo.
 */
const painel = (process.env.PAYLOAD_URL || '').replace(/\/+$/, '')
const tenant = (process.env.SITE_TENANT || '').trim()
const urlDaVitrine =
  painel && tenant ? `${painel}/api/site-vitrine/${encodeURIComponent(tenant)}` : ''

const urlPublica = (process.env.SITE_PUBLIC_URL || 'https://mayck.com.br').replace(
  /\/+$/,
  '',
)
const dataDoBuild = new Date().toISOString().slice(0, 10)

export default defineConfig({
  site: urlPublica,
  output: 'server',
  adapter: cloudflare({
    imageService: 'passthrough',
  }),
  // Template sem sessão/KV — evita binding SESSION no Worker.
  session: false,
  vite: {
    define: {
      'import.meta.env.SITE_VITRINE_URL': JSON.stringify(urlDaVitrine),
      'import.meta.env.SITE_TENANT': JSON.stringify(tenant),
      'import.meta.env.SITE_PUBLIC_URL': JSON.stringify(urlPublica),
      'import.meta.env.SITE_BUILD_DATE': JSON.stringify(dataDoBuild),
    },
  },
})
