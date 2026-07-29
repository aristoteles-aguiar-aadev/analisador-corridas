import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useSettingsStore } from '../../../src/stores/settings'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

beforeEach(() => setActivePinia(createPinia()))

describe('settings store', () => {
  it('exige custo por km antes da primeira análise e persiste alterações', async () => {
    const repository = {
      load: vi.fn().mockResolvedValue({
        profile: DEFAULT_PROFILES.balanced,
        costPerKm: null,
        preferredDistanceMode: 'total',
      }),
      save: vi.fn().mockResolvedValue(undefined),
    }
    const store = useSettingsStore()

    await store.initialize(repository)
    expect(store.isReadyForAnalysis).toBe(false)

    await store.setCostPerKm(0.75)
    expect(store.isReadyForAnalysis).toBe(true)
    expect(repository.save).toHaveBeenCalled()
  })

  it('mantém configurações em memória quando a persistência falha', async () => {
    const repository = {
      load: vi.fn().mockResolvedValue({
        profile: DEFAULT_PROFILES.balanced,
        costPerKm: null,
        preferredDistanceMode: 'total',
      }),
      save: vi.fn().mockRejectedValue(new Error('quota')),
    }
    const store = useSettingsStore()

    await store.initialize(repository)
    await store.setCostPerKm(0.8)

    expect(store.settings.costPerKm).toBe(0.8)
    expect(store.storageWarning).toContain('não puderam ser salvas')
  })

  it('permite fechar o aviso de armazenamento', async () => {
    const repository = {
      load: vi.fn().mockRejectedValue(new Error('blocked')),
      save: vi.fn(),
    }
    const store = useSettingsStore()

    await store.initialize(repository)
    expect(store.storageWarning).not.toBe('')
    store.clearStorageWarning()
    expect(store.storageWarning).toBe('')
  })

})
