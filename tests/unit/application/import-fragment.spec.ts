import { describe, expect, it, vi } from 'vitest'
import { consumeImportFragment } from '../../../src/application/import-fragment'

describe('consumeImportFragment', () => {
  it('decodifica #import e remove o fragmento da URL', () => {
    const replaceState = vi.fn()
    const text = consumeImportFragment(
      {
        hash: `#import=${encodeURIComponent('Uber\nR$ 20,00')}`,
        pathname: '/app/',
        search: '?x=1',
      },
      { replaceState },
    )

    expect(text).toBe('Uber\nR$ 20,00')
    expect(replaceState).toHaveBeenCalledWith(null, '', '/app/?x=1')
  })

  it('limpa o fragmento mesmo quando o conteúdo é inválido', () => {
    const replaceState = vi.fn()
    expect(consumeImportFragment({ hash: '#import=%E0%A4%A', pathname: '/', search: '' }, { replaceState })).toBeNull()
    expect(replaceState).toHaveBeenCalledWith(null, '', '/')
  })
})
