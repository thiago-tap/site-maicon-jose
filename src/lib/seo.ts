import { AsyncLocalStorage } from 'node:async_hooks'
import { capaDoFilme, type FilmeVitrine } from '../data/filmes'
import { ORIGEM_CANONICA_PADRAO } from './redirecionamento'
import type { Vitrine } from './vitrine'

/** URL pública padrão (domínio próprio). */
export const SITE_PUBLICO_PADRAO = ORIGEM_CANONICA_PADRAO

const origemDaRequisicao = new AsyncLocalStorage<string>()

function origemDe(valor: string | undefined): string | undefined {
  const texto = valor?.trim()
  if (!texto) return undefined
  try {
    const url = new URL(texto)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
    return url.origin
  } catch {
    return undefined
  }
}

function urlPublicaConfigurada(): string | undefined {
  const env = typeof import.meta.env.SITE_PUBLIC_URL === 'string' ? import.meta.env.SITE_PUBLIC_URL.trim() : ''
  return origemDe(env)
}

function urlConfigurada(): string {
  return urlPublicaConfigurada() || SITE_PUBLICO_PADRAO
}

/**
 * Domínio que o Google deve indexar: `tenant.url` do painel, senão `SITE_PUBLIC_URL`,
 * senão o host deste pedido, senão o domínio padrão.
 */
export function urlCanonica(dados?: { tenant?: { url?: string } }, origemDoPedido?: string): string {
  return origemDe(dados?.tenant?.url) || urlPublicaConfigurada() || origemDe(origemDoPedido) || SITE_PUBLICO_PADRAO
}

/** Vale para canonical, JSON-LD, robots e sitemap desta requisição. */
export function comOrigem<T>(origem: string, fn: () => T): T {
  return origemDaRequisicao.run(origem, fn)
}

export function urlDoSite(): string {
  return origemDaRequisicao.getStore() || urlConfigurada()
}

export function absoluto(caminho: string, base = urlDoSite()): string {
  if (/^https?:\/\//i.test(caminho)) return caminho
  const path = caminho.startsWith('/') ? caminho : `/${caminho}`
  return `${base}${path}`
}

export function truncarMeta(texto: string, max = 155): string {
  const limpo = texto.replace(/\s+/g, ' ').trim()
  if (limpo.length <= max) return limpo
  return `${limpo.slice(0, max - 1).trimEnd()}…`
}

/** Descrição SEO do questionário (fallback). */
export const DESCRICAO_SEO_PADRAO =
  'Mayck Filmes: filmes de casamento cinematográficos, clássicos e acolhedores em Brasília-DF e destinos. Peça seu orçamento e eternize seu grande dia.'

export const TITULO_SEO_PADRAO = 'Mayck Filmes | Filmmaker de Casamentos em Brasília-DF'

/** Title da aba: painel (`tituloSeo`) → montagem → fallback. */
export function tituloSeoDaVitrine(dados: Vitrine): string {
  const direto = dados.identidade?.tituloSeo?.trim()
  if (direto) return truncarMeta(direto, 70)

  const nome =
    dados.identidade?.nome?.trim() ||
    dados.identidade?.nomeDoSite?.trim() ||
    'Mayck Filmes'
  const especialidade =
    dados.inicio?.especialidade?.trim() ||
    dados.identidade?.especialidade?.trim() ||
    'Filmmaker de casamentos'
  const lugar = [dados.identidade?.cidade?.trim(), dados.identidade?.uf?.trim()]
    .filter(Boolean)
    .join('-')
  const montado = lugar ? `${nome} | ${especialidade} em ${lugar}` : `${nome} | ${especialidade}`
  return truncarMeta(montado, 70) || TITULO_SEO_PADRAO
}

export const OG_IMAGE_CAMINHO = '/og-image.jpg'
export const OG_IMAGE_LARGURA = 1200
export const OG_IMAGE_ALTURA = 630

function imagemSocialDoPainel(dados: Vitrine): string | undefined {
  const social =
    dados.marca?.imagemSocial?.fontesAoVivo?.computador?.src ||
    dados.marca?.imagemSocial?.fontesAoVivo?.base?.src ||
    (dados.marca?.imagemSocial?.url?.startsWith('https://') ? dados.marca.imagemSocial.url : undefined)
  return social || undefined
}

/** Imagem de compartilhamento: OG dedicada do painel, senão a arte padrão com a logo. */
export function imagemSocial(dados: Vitrine): string {
  return imagemSocialDoPainel(dados) || absoluto(OG_IMAGE_CAMINHO)
}

export type DimensoesImagem = { largura: number; altura: number }

function dimensoesConhecidas(url: string, dados: Vitrine): DimensoesImagem | undefined {
  const social = dados.marca?.imagemSocial
  const candidatos = [social?.fontesAoVivo?.computador, social?.fontesAoVivo?.base]
  for (const fonte of candidatos) {
    if (fonte?.src === url && fonte.width && fonte.height) {
      return { largura: fonte.width, altura: fonte.height }
    }
  }
  if (social?.url === url && social.largura && social.altura) {
    return { largura: social.largura, altura: social.altura }
  }

  if (/\/og-image\.jpe?g(?:$|\?)/i.test(url)) {
    return { largura: OG_IMAGE_LARGURA, altura: OG_IMAGE_ALTURA }
  }
  return undefined
}

/** Dimensões OG quando o painel informa largura/altura ou a arte padrão é usada. */
export function dimensoesImagemSocial(dados: Vitrine, url = imagemSocial(dados)): DimensoesImagem | undefined {
  if (!url) return undefined
  return dimensoesConhecidas(url, dados)
}

export function tipoImagemSocial(url: string): string {
  if (/\.png(?:$|\?)/i.test(url)) return 'image/png'
  if (/\.webp(?:$|\?)/i.test(url)) return 'image/webp'
  if (/\.gif(?:$|\?)/i.test(url)) return 'image/gif'
  return 'image/jpeg'
}

function diaIso(valor: string | number | undefined | null): string | undefined {
  if (valor == null) return undefined
  const texto = String(valor).trim()
  if (!texto) return undefined
  const dia = texto.slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(dia) ? dia : undefined
}

function diaValido(dia: string): boolean {
  const [ano, mes, diaMes] = dia.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes - 1, diaMes))
  return data.getUTCFullYear() === ano && data.getUTCMonth() === mes - 1 && data.getUTCDate() === diaMes
}

function fusoValido(fuso: string): boolean {
  if (fuso === 'Z') return true
  const partes = fuso.match(/^([+-])(\d{2}):?(\d{2})$/)
  if (!partes) return false
  const horas = Number(partes[2])
  const minutos = Number(partes[3])
  return horas <= 14 && minutos <= 59
}

/**
 * `uploadDate` do VideoObject em ISO 8601 com fuso.
 * Data simples vira meia-noite em `-03:00`, sem mudar o dia.
 * Horário e fuso da fonte são preservados. Sem data válida, não inventa valor.
 */
export function uploadDateIso8601(valor: string | number | undefined | null): string | undefined {
  if (valor == null) return undefined
  const texto = String(valor).trim()
  if (!texto) return undefined

  const partes = texto.match(
    /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/,
  )
  if (!partes) return undefined

  const [, dia, hora, minuto, segundo, fracao, fuso] = partes
  if (!dia || !diaValido(dia)) return undefined
  if (!hora || !minuto) return `${dia}T00:00:00-03:00`

  const horas = Number(hora)
  const minutos = Number(minuto)
  const segundos = segundo == null ? 0 : Number(segundo)
  if (horas > 23 || minutos > 59 || segundos > 59) return undefined
  if (fuso && !fusoValido(fuso)) return undefined

  if (fuso) return texto.includes(' ') ? texto.replace(' ', 'T') : texto
  return `${dia}T${hora}:${minuto}:${segundo ?? '00'}${fracao ?? ''}-03:00`
}

function dataDeUploadDoFilme(filme: FilmeVitrine): string | undefined {
  return (
    diaIso(filme.uploadDate) ||
    diaIso(filme.publicadoEm) ||
    diaIso(filme.dataPublicacao) ||
    diaIso(filme.data)
  )
}

function uploadDateBrutoDoFilme(filme: FilmeVitrine): string | undefined {
  for (const valor of [filme.uploadDate, filme.publicadoEm, filme.dataPublicacao, filme.data]) {
    if (uploadDateIso8601(valor)) return String(valor).trim()
  }
  return undefined
}

/** Datas e durações conferidas nas páginas públicas dos trailers em 28/12/2026. */
const METADADOS_CONHECIDOS: Record<string, { uploadDate: string; duration: string }> = {
  YlAOIQvs1sg: { uploadDate: '2026-11-05', duration: 'PT1M24S' },
  '1lf1Nv_BBuU': { uploadDate: '2026-11-05', duration: 'PT2M3S' },
}

type MetadadosVideo = { uploadDate?: string; duration?: string }

const TTL_FALHA_MS = 60_000
const cacheYoutube = new Map<string, { meta: MetadadosVideo; expira: number }>()
const buscasYoutube = new Map<string, Promise<MetadadosVideo>>()

function duracaoDoFilme(filme: FilmeVitrine): string | undefined {
  const texto = filme.duration?.trim()
  return texto && /^PT(?:\d+H)?(?:\d+M)?(?:\d+S)?$/.test(texto) && texto !== 'PT' ? texto : undefined
}

function segundosParaIso(valor: string | undefined): string | undefined {
  const total = Number(valor)
  if (!Number.isFinite(total) || total <= 0) return undefined
  const horas = Math.floor(total / 3600)
  const minutos = Math.floor((total % 3600) / 60)
  const segundos = total % 60
  return `PT${horas ? `${horas}H` : ''}${minutos ? `${minutos}M` : ''}${segundos ? `${segundos}S` : ''}`
}

function playerDoYoutube(html: string): { lengthSeconds?: string; publishDate?: string } | undefined {
  const marca = 'ytInitialPlayerResponse = '
  const inicio = html.indexOf(marca)
  if (inicio < 0) return undefined
  const jsonInicio = inicio + marca.length
  let profundidade = 0
  for (let i = jsonInicio; i < html.length; i++) {
    const caractere = html[i]
    if (caractere === '{') profundidade++
    else if (caractere === '}') {
      profundidade--
      if (profundidade === 0) {
        try {
          const dados = JSON.parse(html.slice(jsonInicio, i + 1)) as {
            videoDetails?: { lengthSeconds?: string }
            microformat?: { playerMicroformatRenderer?: { publishDate?: string; uploadDate?: string } }
          }
          return {
            lengthSeconds: dados.videoDetails?.lengthSeconds,
            publishDate:
              dados.microformat?.playerMicroformatRenderer?.uploadDate ||
              dados.microformat?.playerMicroformatRenderer?.publishDate,
          }
        } catch {
          return undefined
        }
      }
    }
  }
  return undefined
}

async function buscarMetadadosYoutube(youtubeId: string): Promise<MetadadosVideo> {
  try {
    const resposta = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`, {
      headers: {
        'Accept-Language': 'en',
        'User-Agent': 'Mozilla/5.0',
      },
      signal: AbortSignal.timeout(4000),
    })
    if (!resposta.ok) return {}
    const html = await resposta.text()
    const player = playerDoYoutube(html)
    return {
      uploadDate: uploadDateIso8601(player?.publishDate),
      duration: segundosParaIso(player?.lengthSeconds),
    }
  } catch {
    return {}
  }
}

async function metadadosDoYoutube(youtubeId: string): Promise<MetadadosVideo> {
  const agora = Date.now()
  const cached = cacheYoutube.get(youtubeId)
  if (cached && cached.expira > agora) return cached.meta

  const emAndamento = buscasYoutube.get(youtubeId)
  if (emAndamento) return emAndamento

  const busca = buscarMetadadosYoutube(youtubeId)
    .then((meta) => {
      const falhou = !meta.uploadDate && !meta.duration
      cacheYoutube.set(youtubeId, {
        meta,
        expira: falhou ? Date.now() + TTL_FALHA_MS : Number.POSITIVE_INFINITY,
      })
      return meta
    })
    .finally(() => {
      buscasYoutube.delete(youtubeId)
    })

  buscasYoutube.set(youtubeId, busca)
  return busca
}

function descricaoDoFilme(filme: FilmeVitrine): string {
  const propria = filme.descricao?.trim()
  if (propria) return propria
  const meta = [filme.casal?.trim(), filme.local?.trim()].filter(Boolean).join(' · ')
  return meta ? `${filme.titulo} — ${meta}` : filme.titulo
}

function thumbnailDoFilme(filme: FilmeVitrine): string | undefined {
  if (filme.youtubeId) {
    return `https://i.ytimg.com/vi/${encodeURIComponent(filme.youtubeId)}/maxresdefault.jpg`
  }
  return capaDoFilme(filme)?.src
}

/** VideoObject por filme. Sem `uploadDate` real, o vídeo não entra no JSON-LD. */
export async function videoObjectJsonLd(filme: FilmeVitrine): Promise<Record<string, unknown> | null> {
  const nome = filme.titulo?.trim()
  if (!nome) return null

  const youtubeId = filme.youtubeId?.trim()
  const contentUrl = filme.url?.trim() || (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : undefined)
  const embedUrl = youtubeId ? `https://www.youtube.com/embed/${encodeURIComponent(youtubeId)}` : undefined
  const thumbnailUrl = thumbnailDoFilme(filme)
  const conhecido = youtubeId ? METADADOS_CONHECIDOS[youtubeId] : undefined
  let uploadDate = uploadDateIso8601(uploadDateBrutoDoFilme(filme) || conhecido?.uploadDate)
  let duration = duracaoDoFilme(filme) || conhecido?.duration

  if (youtubeId && (!uploadDate || !duration)) {
    const remoto = await metadadosDoYoutube(youtubeId)
    uploadDate = uploadDate || uploadDateIso8601(remoto.uploadDate)
    duration = duration || remoto.duration
  }

  if (!uploadDate) return null
  const descricao = descricaoDoFilme(filme)

  return {
    '@type': 'VideoObject',
    name: nome,
    description: descricao,
    uploadDate,
    ...(duration ? { duration } : {}),
    ...(thumbnailUrl ? { thumbnailUrl } : {}),
    ...(embedUrl ? { embedUrl } : {}),
    ...(contentUrl ? { contentUrl } : {}),
  }
}

export async function videosJsonLd(filmes: FilmeVitrine[] | undefined): Promise<Array<Record<string, unknown>>> {
  const itens = await Promise.all((filmes || []).map((filme) => videoObjectJsonLd(filme)))
  return itens.filter((item): item is Record<string, unknown> => Boolean(item))
}

/** lastmod do sitemap: data mais recente do painel ou do build. */
export function lastmodDoSitemap(dados: Vitrine): string {
  const datas = [
    diaIso(dados.geradoEm),
    ...(dados.filmes || []).map(dataDeUploadDoFilme),
    diaIso(typeof import.meta.env.SITE_BUILD_DATE === 'string' ? import.meta.env.SITE_BUILD_DATE : undefined),
  ].filter((dia): dia is string => Boolean(dia))
  datas.sort()
  return datas.at(-1) || new Date().toISOString().slice(0, 10)
}

export function dadosNegocioJsonLd(dados: Vitrine, paginaUrl: string) {
  const nome =
    dados.identidade?.nome?.trim() ||
    dados.identidade?.nomeDoSite?.trim() ||
    dados.identidade?.fotografo?.trim() ||
    'Mayck Filmes'
  const descricao =
    dados.identidade?.descricao?.trim() || DESCRICAO_SEO_PADRAO
  const telefone = dados.contato?.whatsapp?.numero?.replace(/\D/g, '')
  const sameAs = [
    dados.contato?.instagram?.url,
    dados.contato?.youtube?.url,
  ].filter((u): u is string => Boolean(u?.trim()))

  return {
    '@type': 'ProfessionalService',
    '@id': `${urlDoSite()}/#negocio`,
    name: nome,
    alternateName: 'Mayck Filmes',
    description: descricao,
    url: urlDoSite(),
    ...(telefone && { telephone: `+${telefone}` }),
    ...(dados.contato?.email && { email: dados.contato.email }),
    priceRange: '$$',
    image: imagemSocial(dados),
    sameAs,
    founder: {
      '@type': 'Person',
      name: 'Maicon José Oliveira da Vera',
      alternateName: 'Mayck',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: dados.identidade?.cidade || 'Brasília',
      addressRegion: dados.identidade?.uf || 'DF',
      addressCountry: 'BR',
    },
    areaServed: [
      { '@type': 'City', name: 'Brasília' },
      { '@type': 'AdministrativeArea', name: 'Distrito Federal' },
      { '@type': 'Country', name: 'Brasil' },
    ],
    knowsAbout: [
      'Filme de casamento',
      'Filmmaker de casamento Brasília',
      'Filmagem cinematográfica de casamento',
      'Pré-wedding',
      'Casamento civil',
    ],
    mainEntityOfPage: paginaUrl,
  }
}

export function faqJsonLd(
  perguntas: Array<{ pergunta: string; resposta: string }>,
) {
  if (!perguntas.length) return null
  return {
    '@type': 'FAQPage',
    mainEntity: perguntas.map((item) => ({
      '@type': 'Question',
      name: item.pergunta,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.resposta,
      },
    })),
  }
}

export function breadcrumbJsonLd(itens: Array<{ nome: string; caminho: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: itens.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.nome,
      item: absoluto(item.caminho),
    })),
  }
}
