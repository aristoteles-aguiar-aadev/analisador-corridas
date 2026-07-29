import type { ThresholdProfile } from './models'

export const DEFAULT_PROFILES = {
  economical: {
    name: 'Econômico',
    minValuePerKm: 1.5,
    minValuePerHour: 25,
    minProfit: 8,
  },
  balanced: {
    name: 'Equilibrado',
    minValuePerKm: 2,
    minValuePerHour: 35,
    minProfit: 15,
  },
  demanding: {
    name: 'Exigente',
    minValuePerKm: 2.5,
    minValuePerHour: 45,
    minProfit: 25,
  },
} satisfies Record<string, ThresholdProfile>

export const PROFILE_LIST: readonly ThresholdProfile[] = [
  DEFAULT_PROFILES.economical,
  DEFAULT_PROFILES.balanced,
  DEFAULT_PROFILES.demanding,
]
