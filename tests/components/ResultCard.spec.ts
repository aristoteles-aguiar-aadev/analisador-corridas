import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ResultCard from '../../src/components/ResultCard.vue'
import { DEFAULT_PROFILES } from '../../src/domain/profiles'
import type { RideAnalysis } from '../../src/domain/models'

const analysis: RideAnalysis = {
  id: '1',
  createdAt: '2026-07-28T12:00:00.000Z',
  platform: '99',
  offerValue: 21.4,
  pickupDistanceKm: 1,
  pickupTimeMinutes: 5,
  tripDistanceKm: 11.1,
  tripTimeMinutes: 30,
  distanceMode: 'total',
  consideredDistanceKm: 12.1,
  consideredTimeMinutes: 35,
  costPerKm: 0,
  valuePerKm: 1.92,
  valuePerHour: 41.5,
  estimatedProfit: 21.4,
  classification: 'warning',
  profileSnapshot: DEFAULT_PROFILES.balanced,
}

describe('ResultCard', () => {
  it('mostra somente os indicadores aprovados', () => {
    const wrapper = mount(ResultCard, { props: { analysis } })

    expect(wrapper.text()).toContain('Pense duas vezes')
    expect(wrapper.text()).toContain('R$/Km')
    expect(wrapper.text()).toContain('1,92')
    expect(wrapper.text()).toContain('R$/Hora')
    expect(wrapper.text()).toContain('41,50')
    expect(wrapper.text()).toContain('Lucro')
    expect(wrapper.text()).toContain('21,40')
    expect(wrapper.text()).toContain('35min · 12,1km')
    expect(wrapper.find('[data-testid="platform-99"]').exists()).toBe(true)
  })

  it('emite abertura da correção ao tocar no card', async () => {
    const wrapper = mount(ResultCard, { props: { analysis } })

    await wrapper.get('[data-testid="result-card"]').trigger('click')

    expect(wrapper.emitted('open-correction')).toHaveLength(1)
  })

  it.each([
    ['good', 'Oferta Boa'],
    ['warning', 'Pense duas vezes'],
    ['bad', 'Oferta Ruim'],
  ] as const)('exibe o título correspondente a %s', (classification, expected) => {
    const wrapper = mount(ResultCard, {
      props: { analysis: { ...analysis, classification } },
    })

    expect(wrapper.get('h1').text()).toBe(expected)
  })
})
