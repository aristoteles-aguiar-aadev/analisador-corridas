import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AppSettings, RideAnalysis } from '../domain/models'

export const DATABASE_NAME = 'ride-analyzer'
export const DATABASE_VERSION = 1

interface RideDb extends DBSchema {
  analyses: {
    key: string
    value: RideAnalysis
    indexes: { 'by-created-at': string }
  }
  settings: {
    key: 'current'
    value: AppSettings
  }
}

let databasePromise: Promise<IDBPDatabase<RideDb>> | null = null

export function openRideDatabase(): Promise<IDBPDatabase<RideDb>> {
  databasePromise ??= openDB<RideDb>(DATABASE_NAME, DATABASE_VERSION, {
    upgrade(database) {
      const analyses = database.createObjectStore('analyses', { keyPath: 'id' })
      analyses.createIndex('by-created-at', 'createdAt')
      database.createObjectStore('settings')
    },
  })

  return databasePromise
}

export async function resetRideDatabaseForTests(): Promise<void> {
  if (databasePromise) {
    const database = await databasePromise
    database.close()
  }
  databasePromise = null
}
