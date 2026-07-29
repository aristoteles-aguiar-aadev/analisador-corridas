import type { AnalysisRepository } from '../application/ports'
import type { RideAnalysis } from '../domain/models'
import { openRideDatabase } from './db'

const HISTORY_LIMIT = 20

export class IndexedDbAnalysisRepository implements AnalysisRepository {
  async save(analysis: RideAnalysis): Promise<void> {
    const database = await openRideDatabase()
    await database.put('analyses', analysis)

    const all = await this.listRecent(Number.MAX_SAFE_INTEGER)
    const stale = all.slice(HISTORY_LIMIT)
    if (stale.length === 0) return

    const transaction = database.transaction('analyses', 'readwrite')
    await Promise.all(stale.map((item) => transaction.store.delete(item.id)))
    await transaction.done
  }

  async listRecent(limit: number): Promise<RideAnalysis[]> {
    const database = await openRideDatabase()
    const all = await database.getAllFromIndex('analyses', 'by-created-at')
    return all
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .slice(0, Math.max(0, limit))
  }

  async update(analysis: RideAnalysis): Promise<void> {
    const database = await openRideDatabase()
    await database.put('analyses', analysis)
  }

  async delete(id: string): Promise<void> {
    const database = await openRideDatabase()
    await database.delete('analyses', id)
  }

  async clear(): Promise<void> {
    const database = await openRideDatabase()
    await database.clear('analyses')
  }
}
