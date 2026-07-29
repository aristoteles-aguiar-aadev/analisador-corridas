import type { SettingsRepository } from '../application/ports'
import type { AppSettings } from '../domain/models'
import { DEFAULT_PROFILES } from '../domain/profiles'
import { openRideDatabase } from './db'

export const DEFAULT_SETTINGS: AppSettings = {
  profile: { ...DEFAULT_PROFILES.balanced },
  costPerKm: null,
  preferredDistanceMode: 'total',
}

export class IndexedDbSettingsRepository implements SettingsRepository {
  async load(): Promise<AppSettings> {
    const database = await openRideDatabase()
    const stored = await database.get('settings', 'current')
    return stored ? structuredClone(stored) : structuredClone(DEFAULT_SETTINGS)
  }

  async save(settings: AppSettings): Promise<void> {
    const database = await openRideDatabase()
    await database.put('settings', structuredClone(settings), 'current')
  }
}
