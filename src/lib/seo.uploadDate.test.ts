import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { FilmeVitrine } from '../data/filmes'
import { uploadDateIso8601, videoObjectJsonLd } from './seo'

function filme(parcial: Partial<FilmeVitrine> & Pick<FilmeVitrine, 'titulo'>): FilmeVitrine {
  return {
    id: 'filme-teste',
    youtubeId: '',
    url: '',
    ...parcial,
  }
}

describe('uploadDateIso8601', () => {
  it('completa data simples com meia-noite em -03:00 sem mudar o dia', () => {
    assert.equal(uploadDateIso8601('2026-12-28'), '2026-12-28T00:00:00-03:00')
  })

  it('mantém data com horário e fuso', () => {
    assert.equal(uploadDateIso8601('2026-12-28T18:45:12-03:00'), '2026-12-28T18:45:12-03:00')
    assert.equal(uploadDateIso8601('2026-12-28T21:45:12Z'), '2026-12-28T21:45:12Z')
  })

  it('não inventa data quando o valor está ausente', () => {
    assert.equal(uploadDateIso8601(undefined), undefined)
    assert.equal(uploadDateIso8601(''), undefined)
    assert.equal(uploadDateIso8601('sem-data'), undefined)
  })

  it('rejeita fuso numérico fora do intervalo', () => {
    assert.equal(uploadDateIso8601('2026-12-28T18:45:12+99:00'), undefined)
    assert.equal(uploadDateIso8601('2026-12-28T18:45:12-03:99'), undefined)
  })

  it('preserva segundos fracionários ao completar o fuso', () => {
    assert.equal(uploadDateIso8601('2026-12-28T18:45:12.250'), '2026-12-28T18:45:12.250-03:00')
  })
})

describe('videoObjectJsonLd uploadDate', () => {
  it('emite data simples como ISO 8601 com fuso', async () => {
    const video = await videoObjectJsonLd(
      filme({ titulo: 'Filme com data', uploadDate: '2026-12-28' }),
    )
    assert.equal(video?.uploadDate, '2026-12-28T00:00:00-03:00')
  })

  it('emite data com horário e fuso sem alterar o valor', async () => {
    const video = await videoObjectJsonLd(
      filme({ titulo: 'Filme com horário', uploadDate: '2026-12-28T18:45:12-03:00' }),
    )
    assert.equal(video?.uploadDate, '2026-12-28T18:45:12-03:00')
  })

  it('omite o VideoObject quando não há data', async () => {
    const video = await videoObjectJsonLd(filme({ titulo: 'Filme sem data' }))
    assert.equal(video, null)
  })
})
