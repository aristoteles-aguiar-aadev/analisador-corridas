import type { AppSettings, RideAnalysis } from '../domain/models'

export interface AnalysisRepository {
  save(analysis: RideAnalysis): Promise<void>
  listRecent(limit: number): Promise<RideAnalysis[]>
  update(analysis: RideAnalysis): Promise<void>
  delete(id: string): Promise<void>
  clear(): Promise<void>
}

export interface SettingsRepository {
  load(): Promise<AppSettings>
  save(settings: AppSettings): Promise<void>
}

export interface OcrService {
  recognize(image: File): Promise<string>
}
