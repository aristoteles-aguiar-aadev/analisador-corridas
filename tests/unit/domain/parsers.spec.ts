import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseOfferText } from '../../../src/domain/parsers'

const fixture = (name: string) => readFileSync(new URL(`../../fixtures/ocr/${name}`, import.meta.url), 'utf8')

describe('parseOfferText', () => {
  it('extrai oferta Uber em dois trechos', () => {
    const result = parseOfferText(fixture('uber-basic.txt'), 'total')
    expect(result.input).toEqual({
      platform: 'uber',
      offerValue: 23.47,
      pickupDistanceKm: 1.3,
      pickupTimeMinutes: 5,
      tripDistanceKm: 6.8,
      tripTimeMinutes: 12,
      distanceMode: 'total',
    })
    expect(result.missingFields).toEqual([])
  })

  it('extrai oferta 99 em dois trechos', () => {
    const result = parseOfferText(fixture('99-basic.txt'), 'trip')
    expect(result.input.platform).toBe('99')
    expect(result.input.offerValue).toBe(18.2)
    expect(result.input.pickupDistanceKm).toBe(0.9)
    expect(result.input.tripDistanceKm).toBe(5.6)
    expect(result.input.distanceMode).toBe('trip')
  })

  it('marca campos ausentes sem inventar valores', () => {
    const result = parseOfferText('Uber\nR$ 20,00\n10 min', 'total')
    expect(result.missingFields).toEqual(expect.arrayContaining([
      'pickupDistanceKm',
      'pickupTimeMinutes',
      'tripDistanceKm',
      'tripTimeMinutes',
    ]))
  })

  it('normaliza ponto médio e espaços duplicados', () => {
    const result = parseOfferText('99 Pop\nR$ 15,90\n4 min  ·  1,1 km\n9 min • 4,2 km', 'total')
    expect(result.input.pickupDistanceKm).toBe(1.1)
    expect(result.input.tripDistanceKm).toBe(4.2)
  })
})
