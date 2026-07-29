import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import CorrectionSheet from '../../src/components/CorrectionSheet.vue'

const input = {
  platform: 'uber' as const,
  offerValue: 23.47,
  pickupDistanceKm: 1.3,
  pickupTimeMinutes: 5,
  tripDistanceKm: 6.8,
  tripTimeMinutes: 12,
  distanceMode: 'total' as const,
}

describe('CorrectionSheet', () => {
  it('emite todos os trechos revisados ao recalcular', async () => {
    const wrapper = mount(CorrectionSheet, {
      props: { modelValue: true, input, errors: [] },
    })

    await wrapper.get('[name="offerValue"]').setValue('25,00')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('recalculate')?.[0]?.[0]).toMatchObject({ offerValue: 25 })
  })

  it('não emite dados incompletos', async () => {
    const wrapper = mount(CorrectionSheet, {
      props: { modelValue: true, input, errors: [] },
    })

    await wrapper.get('[name="tripDistanceKm"]').setValue('')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('recalculate')).toBeUndefined()
    expect(wrapper.text()).toContain('Informe a distância da viagem.')
  })
})
