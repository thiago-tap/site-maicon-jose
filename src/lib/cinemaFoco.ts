export function focaveisDoModal(raiz: HTMLElement): HTMLElement[] {
  return [...raiz.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), iframe')].filter((el) => {
    if (el.closest('[hidden]')) return false
    return true
  })
}

export function definirFundoInerte(modal: HTMLElement, ativo: boolean): void {
  for (const filho of document.body.children) {
    if (!(filho instanceof HTMLElement) || filho === modal) continue
    filho.toggleAttribute('inert', ativo)
  }
}

export function prenderTab(evento: KeyboardEvent, modal: HTMLElement): void {
  if (evento.key !== 'Tab') return
  const lista = focaveisDoModal(modal)
  if (lista.length === 0) return
  const primeiro = lista[0]
  const ultimo = lista[lista.length - 1]
  const ativo = document.activeElement
  if (!(ativo instanceof HTMLElement) || !modal.contains(ativo)) {
    evento.preventDefault()
    ;(evento.shiftKey ? ultimo : primeiro).focus()
    return
  }
  if (evento.shiftKey && ativo === primeiro) {
    evento.preventDefault()
    ultimo.focus()
  } else if (!evento.shiftKey && ativo === ultimo) {
    evento.preventDefault()
    primeiro.focus()
  }
}
