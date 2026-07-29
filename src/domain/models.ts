export type Platform = 'uber' | '99' | 'unknown'
export type DistanceMode = 'trip' | 'total'
export type Classification = 'good' | 'warning' | 'bad'
export type ProfileName = 'Econômico' | 'Equilibrado' | 'Exigente' | 'Personalizado'

export interface ThresholdProfile {
  name: ProfileName
  minValuePerKm: number
  minValuePerHour: number
  minProfit: number
}

export interface RideInput {
  platform: Platform
  offerValue: number
  pickupDistanceKm: number
  pickupTimeMinutes: number
  tripDistanceKm: number
  tripTimeMinutes: number
  distanceMode: DistanceMode
}

export interface RideAnalysis extends RideInput {
  id: string
  createdAt: string
  consideredDistanceKm: number
  consideredTimeMinutes: number
  costPerKm: number
  valuePerKm: number
  valuePerHour: number
  estimatedProfit: number
  classification: Classification
  profileSnapshot: ThresholdProfile
}

export interface AppSettings {
  profile: ThresholdProfile
  costPerKm: number | null
  preferredDistanceMode: DistanceMode
}
