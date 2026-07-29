import type { AppSettings, Classification, RideAnalysis, RideInput } from './models'

export interface AnalysisMetadata {
  id: string
  createdAt: string
}

function consideredMetrics(input: RideInput): { distanceKm: number; timeMinutes: number } {
  if (input.distanceMode === 'trip') {
    return {
      distanceKm: input.tripDistanceKm,
      timeMinutes: input.tripTimeMinutes,
    }
  }

  return {
    distanceKm: input.pickupDistanceKm + input.tripDistanceKm,
    timeMinutes: input.pickupTimeMinutes + input.tripTimeMinutes,
  }
}

export function validateRideInput(input: RideInput, costPerKm: number | null): string[] {
  const errors: string[] = []
  const considered = consideredMetrics(input)

  if (input.platform === 'unknown') errors.push('Selecione Uber ou 99.')
  if (!Number.isFinite(input.offerValue) || input.offerValue <= 0) {
    errors.push('Informe um valor de oferta maior que zero.')
  }
  if (!Number.isFinite(considered.distanceKm) || considered.distanceKm <= 0) {
    errors.push('Informe uma distância considerada maior que zero.')
  }
  if (!Number.isFinite(considered.timeMinutes) || considered.timeMinutes <= 0) {
    errors.push('Informe um tempo considerado maior que zero.')
  }
  if (costPerKm === null || !Number.isFinite(costPerKm) || costPerKm < 0) {
    errors.push('Informe um custo por km válido.')
  }

  return errors
}

function classify(
  valuePerKm: number,
  valuePerHour: number,
  estimatedProfit: number,
  settings: AppSettings,
): Classification {
  const criteriaMet = [
    valuePerKm >= settings.profile.minValuePerKm,
    valuePerHour >= settings.profile.minValuePerHour,
    estimatedProfit >= settings.profile.minProfit,
  ].filter(Boolean).length

  if (criteriaMet === 3) return 'good'
  if (criteriaMet === 2) return 'warning'
  return 'bad'
}

export function calculateRideAnalysis(
  input: RideInput,
  settings: AppSettings & { costPerKm: number },
  metadata: AnalysisMetadata,
): RideAnalysis {
  const considered = consideredMetrics(input)
  const valuePerKm = input.offerValue / considered.distanceKm
  const valuePerHour = input.offerValue / (considered.timeMinutes / 60)
  const estimatedProfit = input.offerValue - considered.distanceKm * settings.costPerKm

  return {
    ...input,
    ...metadata,
    consideredDistanceKm: considered.distanceKm,
    consideredTimeMinutes: considered.timeMinutes,
    costPerKm: settings.costPerKm,
    valuePerKm,
    valuePerHour,
    estimatedProfit,
    classification: classify(valuePerKm, valuePerHour, estimatedProfit, settings),
    profileSnapshot: { ...settings.profile },
  }
}
