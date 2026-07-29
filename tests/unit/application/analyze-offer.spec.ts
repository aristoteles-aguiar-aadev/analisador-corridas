import { describe, expect, it } from 'vitest'
import { analyzeOfferText } from '../../../src/application/analyze-offer'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

const settings = {
  profile: DEFAULT_PROFILES.balanced,
  costPerKm: 0.75,
  preferredDistanceMode: 'total' as const,
}

describe('analyzeOfferText', () => {
  it('retorna análise quando todos os campos são válidos', () => {
    const result = analyzeOfferText(
      'UberX\nR$ 23,47\n5 min (1,3 km)\n12 min (6,8 km)',
      settings,
      { id: 'ride-1', createdAt: '2026-07-28T12:00:00.000Z' },
    )

    expect(result.analysis?.platform).toBe('uber')
    expect(result.errors).toEqual([])
  })

  it('preserva campos extraídos e retorna erros para abrir correção', () => {
    const result = analyzeOfferText(
      'Uber\nR$ 20,00\n10 min',
      settings,
      { id: 'ride-2', createdAt: '2026-07-28T12:00:00.000Z' },
    )

    expect(result.analysis).toBeNull()
    expect(result.draft.offerValue).toBe(20)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})
