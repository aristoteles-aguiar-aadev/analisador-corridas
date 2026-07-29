import { describe, expect, it } from 'vitest'
import { calculateRideAnalysis, validateRideInput } from '../../../src/domain/calculations'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

const baseInput = {
  platform: 'uber' as const,
  offerValue: 23.47,
  pickupDistanceKm: 1.3,
  pickupTimeMinutes: 5,
  tripDistanceKm: 6.8,
  tripTimeMinutes: 12,
  distanceMode: 'total' as const,
}

describe('calculateRideAnalysis', () => {
  it('calcula distância total, R$/km, R$/hora e lucro sem arredondar internamente', () => {
    const result = calculateRideAnalysis(
      baseInput,
      { profile: DEFAULT_PROFILES.balanced, costPerKm: 0.75, preferredDistanceMode: 'total' },
      { id: 'ride-1', createdAt: '2026-07-28T12:00:00.000Z' },
    )

    expect(result.consideredDistanceKm).toBeCloseTo(8.1)
    expect(result.consideredTimeMinutes).toBe(17)
    expect(result.valuePerKm).toBeCloseTo(23.47 / 8.1)
    expect(result.valuePerHour).toBeCloseTo(23.47 / (17 / 60))
    expect(result.estimatedProfit).toBeCloseTo(23.47 - 8.1 * 0.75)
    expect(result.classification).toBe('good')
  })

  it('usa somente o trecho da viagem quando distanceMode é trip', () => {
    const result = calculateRideAnalysis(
      { ...baseInput, distanceMode: 'trip' },
      { profile: DEFAULT_PROFILES.balanced, costPerKm: 0.75, preferredDistanceMode: 'trip' },
      { id: 'ride-2', createdAt: '2026-07-28T12:00:00.000Z' },
    )

    expect(result.consideredDistanceKm).toBe(6.8)
    expect(result.consideredTimeMinutes).toBe(12)
  })

  it.each([
    [{ minValuePerKm: 2, minValuePerHour: 35, minProfit: 15 }, 'good'],
    [{ minValuePerKm: 3, minValuePerHour: 35, minProfit: 15 }, 'warning'],
    [{ minValuePerKm: 3, minValuePerHour: 90, minProfit: 15 }, 'bad'],
  ] as const)('classifica pela quantidade de critérios atingidos', (limits, expected) => {
    const result = calculateRideAnalysis(
      baseInput,
      {
        profile: { name: 'Personalizado', ...limits },
        costPerKm: 0.75,
        preferredDistanceMode: 'total',
      },
      { id: 'ride-3', createdAt: '2026-07-28T12:00:00.000Z' },
    )

    expect(result.classification).toBe(expected)
  })
})

describe('validateRideInput', () => {
  it('exige plataforma, custo e métricas positivas', () => {
    expect(validateRideInput({ ...baseInput, platform: 'unknown', offerValue: 0 }, null)).toEqual([
      'Selecione Uber ou 99.',
      'Informe um valor de oferta maior que zero.',
      'Informe um custo por km válido.',
    ])
  })
})
