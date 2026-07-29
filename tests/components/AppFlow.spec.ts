import 'fake-indexeddb/auto'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { deleteDB } from 'idb'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.vue'
import { DEFAULT_PROFILES } from '../../src/domain/profiles'
import { DATABASE_NAME, resetRideDatabaseForTests } from '../../src/infrastructure/db'
import { IndexedDbSettingsRepository } from '../../src/infrastructure/settings-repository'

vi.mock('../../src/application/import-fragment', () => ({
  consumeImportFragment: () => 'Uber\nR$ 23,47\n5 min 1,3 km\n12 min 6,8 km',
}))

beforeEach(async () => {
  await resetRideDatabaseForTests()
  await deleteDB(DATABASE_NAME)
  await new IndexedDbSettingsRepository().save({
    profile: DEFAULT_PROFILES.balanced,
    costPerKm: 0.75,
    preferredDistanceMode: 'total',
  })
})

describe('App flow', () => {
  it('remove o fluxo de importação e apresenta o card calculado', async () => {
    const wrapper = mount(App, { global: { plugins: [createPinia()] } })

    await vi.waitFor(() => expect(wrapper.text()).toContain('R$/Km'))
    expect(wrapper.text()).toContain('Oferta Boa')
  })
})
