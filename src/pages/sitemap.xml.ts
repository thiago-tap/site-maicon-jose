import type { APIRoute } from 'astro'
import { urlDoSite } from '../lib/seo'

export const prerender = false

const paginas = ['/', '/filmes', '/agenda']

export const GET: APIRoute = () => {
  const base = urlDoSite()
  const urls = paginas
    .map((caminho) => `  <url>\n    <loc>${base}${caminho}</loc>\n  </url>`)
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
