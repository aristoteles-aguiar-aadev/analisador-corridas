import 'fake-indexeddb/auto'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { deleteDB } from 'idb'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../src/App.vue'
import { DATABASE_NAME, resetRideDatabaseForTests } from '../../src/infrastructure/db'

beforeEach(async () => {
  window.history.replaceState(null, '', '/')
  await resetRideDatabaseForTests()
  await deleteDB(DATABASE_NAME)
})

describe('App', () => {
  it('mostra a ação de selecionar uma captura quando não existe análise', async () => {
    const wrapper = mount(App, { global: { plugins: [createPinia()] } })

    await vi.waitFor(() => expect(wrapper.text()).toContain('Selecionar captura'))
  })
})
