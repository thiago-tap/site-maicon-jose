/** Host antigo da plataforma — sempre aponta para o domínio próprio. */
export const HOST_SUBDOMINIO_ANTIGO = 'maicon-jose.estudiosites.com.br'

/** Destino canônico quando o painel ainda não devolve `tenant.url`. */
export const ORIGEM_CANONICA_PADRAO = 'https://mayck.com.br'

const HOSTS_LOCAIS = new Set(['localhost', '127.0.0.1', '::1', '[::1]'])

export function ehHostLocal(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '')
  return HOSTS_LOCAIS.has(host) || host.endsWith('.localhost')
}

function origemHttps(valor: string | undefined): string | undefined {
  const texto = valor?.trim()
  if (!texto) return undefined
  try {
    const url = new URL(texto)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined
    return `https://${url.host}`
  } catch {
    return undefined
  }
}

function ehDominioProprio(origem: string): boolean {
  try {
    const host = new URL(origem).hostname.toLowerCase()
    if (ehHostLocal(host)) return false
    if (host === HOST_SUBDOMINIO_ANTIGO) return false
    if (host.endsWith('.estudiosites.com.br')) return false
    return true
  } catch {
    return false
  }
}

/** Origem HTTPS do domínio próprio (`tenant.url`), senão o padrão Mayck. */
export function origemCanonicaHttps(urlDoTenant?: string): string {
  const doPainel = origemHttps(urlDoTenant)
  if (doPainel && ehDominioProprio(doPainel)) return doPainel
  return ORIGEM_CANONICA_PADRAO
}

function protocoloDoPedido(request: Request, url: URL): 'http' | 'https' {
  const encaminhado = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
  if (encaminhado === 'http' || encaminhado === 'https') return encaminhado

  const visitante = request.headers.get('cf-visitor')
  if (visitante) {
    try {
      const esquema = (JSON.parse(visitante) as { scheme?: string }).scheme?.toLowerCase()
      if (esquema === 'http' || esquema === 'https') return esquema
    } catch {
      /* cabeçalho inválido — usa o protocolo da URL */
    }
  }

  return url.protocol === 'http:' ? 'http' : 'https'
}

/**
 * 301 para o domínio canônico, preservando caminho e query.
 * Localhost não redireciona. Sem loop: só responde se o destino for outra URL.
 */
export function respostaRedirecionamentoCanonico(
  request: Request,
  urlDoTenant?: string,
): Response | null {
  const url = new URL(request.url)
  if (ehHostLocal(url.hostname)) return null

  const origem = origemCanonicaHttps(urlDoTenant)
  const hostCanonico = new URL(origem).hostname.toLowerCase()
  const hostPedido = url.hostname.toLowerCase()
  const protocolo = protocoloDoPedido(request, url)

  const hostAntigo = hostPedido === HOST_SUBDOMINIO_ANTIGO
  const hostDiferente = hostPedido !== hostCanonico
  const httpNoCanonico = protocolo === 'http' && hostPedido === hostCanonico

  if (!hostAntigo && !hostDiferente && !httpNoCanonico) return null

  const destino = new URL(`${url.pathname}${url.search}`, origem)
  const atual = `${protocolo}://${url.host}${url.pathname}${url.search}`
  if (destino.href === atual) return null

  return new Response(null, {
    status: 301,
    headers: {
      Location: destino.href,
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
