import { describe, expect, it } from 'vitest'
import { formatCurrency, formatDecimal, formatDuration, parsePtBrNumber } from '../../../src/domain/number-format'

describe('number-format', () => {
  it('interpreta números com vírgula decimal e separador de milhar', () => {
    expect(parsePtBrNumber('R$ 1.234,56')).toBe(1234.56)
    expect(parsePtBrNumber('12,1 km')).toBe(12.1)
  })

  it('formata valores para o card', () => {
    expect(formatCurrency(41.5)).toBe('41,50')
    expect(formatDecimal(12.14, 1)).toBe('12,1')
    expect(formatDuration(95)).toBe('1h35m')
  })
})
