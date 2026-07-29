import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { deleteDB } from 'idb'
import { IndexedDbAnalysisRepository } from '../../../src/infrastructure/analysis-repository'
import { DATABASE_NAME, resetRideDatabaseForTests } from '../../../src/infrastructure/db'
import { IndexedDbSettingsRepository } from '../../../src/infrastructure/settings-repository'
import { DEFAULT_PROFILES } from '../../../src/domain/profiles'
import type { RideAnalysis } from '../../../src/domain/models'

const analysis = (index: number): RideAnalysis => ({
  id: `ride-${index}`,
  createdAt: new Date(Date.UTC(2026, 6, 28, 12, index)).toISOString(),
  platform: 'uber',
  offerValue: 20,
  pickupDistanceKm: 1,
  pickupTimeMinutes: 5,
  tripDistanceKm: 5,
  tripTimeMinutes: 10,
  distanceMode: 'total',
  consideredDistanceKm: 6,
  consideredTimeMinutes: 15,
  costPerKm: 0.75,
  valuePerKm: 20 / 6,
  valuePerHour: 80,
  estimatedProfit: 15.5,
  classification: 'good',
  profileSnapshot: DEFAULT_PROFILES.balanced,
})

beforeEach(async () => {
  await resetRideDatabaseForTests()
  await deleteDB(DATABASE_NAME)
})

describe('IndexedDbAnalysisRepository', () => {
  it('mantém somente as 20 análises mais recentes', async () => {
    const repository = new IndexedDbAnalysisRepository()
    for (let index = 0; index < 21; index += 1) {
      await repository.save(analysis(index))
    }

    const all = await repository.listRecent(20)
    expect(all).toHaveLength(20)
    expect(all[0]?.id).toBe('ride-20')
    expect(all.at(-1)?.id).toBe('ride-1')
  })
})

describe('IndexedDbSettingsRepository', () => {
  it('retorna configuração inicial sem custo por km oculto', async () => {
    const repository = new IndexedDbSettingsRepository()
    const settings = await repository.load()

    expect(settings.profile).toEqual(DEFAULT_PROFILES.balanced)
    expect(settings.costPerKm).toBeNull()
    expect(settings.preferredDistanceMode).toBe('total')
  })
})
