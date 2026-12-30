import { registerHooks } from 'node:module'

registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context)
    } catch (erro) {
      const relativo = specifier.startsWith('./') || specifier.startsWith('../')
      const semExtensao = relativo && !/\.[cm]?[jt]s$/.test(specifier)
      if (!semExtensao) throw erro
      return nextResolve(`${specifier}.ts`, context)
    }
  },
})
