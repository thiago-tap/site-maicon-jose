import { defineMiddleware } from 'astro:middleware'
import { comOrigem, urlCanonica } from './lib/seo'
import { buscarVitrine, comVitrine } from './lib/vitrine'

/**
 * HTML curto na borda (s-maxage) + SWR — visita seguinte não espera o painel.
 * Assets /_astro já saem com immutable no adapter.
 * A origem canônica (domínio do painel) vale para canonical, sitemap e robots.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const dados = await buscarVitrine()
  const origem = urlCanonica(dados, new URL(context.request.url).origin)
  return comOrigem(origem, () => comVitrine(dados, async () => {
    const resposta = await next()
    const tipo = resposta.headers.get('content-type') || ''
    if (!tipo.includes('text/html')) return resposta

    const headers = new Headers(resposta.headers)
    if (!headers.has('Cache-Control')) {
      headers.set('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300')
    }
    return new Response(resposta.body, {
      status: resposta.status,
      statusText: resposta.statusText,
      headers,
    })
  }))
})
