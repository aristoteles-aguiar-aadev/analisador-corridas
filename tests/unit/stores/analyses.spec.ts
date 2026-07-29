import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAnalysesStore } from '../../../src/stores/analyses'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'

beforeEach(() => setActivePinia(createPinia()))

const settings = {
  profile: DEFAULT_PROFILES.balanced,
  costPerKm: 0.75,
  preferredDistanceMode: 'total' as const,
}

describe('analyses store', () => {
  it('mantém resultado em memória quando o IndexedDB falha', async () => {
    const repository = {
      listRecent: vi.fn().mockResolvedValue([]),
      save: vi.fn().mockRejectedValue(new Error('quota')),
      update: vi.fn(),
      delete: vi.fn(),
      clear: vi.fn(),
    }
    const store = useAnalysesStore()

    await store.initialize(repository)
    await store.analyzeText('Uber\nR$ 23,47\n5 min 1,3 km\n12 min 6,8 km', settings)

    expect(store.current?.offerValue).toBe(23.47)
    expect(store.storageWarning).toContain('histórico')
  })

  it('preserva o id e a data ao corrigir uma análise existente', async () => {
    const repository = {
      listRecent: vi.fn().mockResolvedValue([]),
      save: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn(),
      clear: vi.fn(),
    }
    const store = useAnalysesStore()

    await store.initialize(repository)
    await store.analyzeText('Uber\nR$ 23,47\n5 min 1,3 km\n12 min 6,8 km', settings)
    const original = store.current
    store.beginCorrection()
    await store.correct({ ...store.draft!, offerValue: 25 }, settings)

    expect(store.current?.id).toBe(original?.id)
    expect(store.current?.createdAt).toBe(original?.createdAt)
    expect(repository.update).toHaveBeenCalledOnce()
  })
})
