import type { APIRoute } from 'astro'
import { lastmodDoSitemap, urlDoSite } from '../lib/seo'
import { buscarVitrine } from '../lib/vitrine'

export const prerender = false

const paginas = ['/', '/filmes', '/agenda', '/politica-de-privacidade']

export const GET: APIRoute = async () => {
  const dados = await buscarVitrine()
  const base = urlDoSite()
  const lastmod = lastmodDoSitemap(dados)
  const urls = paginas
    .map(
      (caminho) =>
        `  <url>\n    <loc>${base}${caminho}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
    )
    .join('\n')
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=60, stale-while-revalidate=300',
    },
  })
}
