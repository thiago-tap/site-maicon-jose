type Parametros = Record<string, string | number | boolean>

/**
 * Dispara evento GA4 só quando `gtag` já existe.
 * O Consent Mode em TagsGoogle/Consentimento decide se o hit é armazenado.
 */
export function rastrear(nome: string, parametros: Parametros = {}): void {
  if (typeof window === 'undefined') return
  if (typeof window.gtag !== 'function') return
  window.gtag('event', nome, parametros)
}

export function paginaAtual(): string {
  return window.location.pathname
}
