import { calculateRideAnalysis, validateRideInput, type AnalysisMetadata } from '../domain/calculations'
import type { AppSettings, RideAnalysis, RideInput } from '../domain/models'
import { parseOfferText, type RideInputField } from '../domain/parsers'

export interface AnalyzeOfferResult {
  draft: RideInput
  analysis: RideAnalysis | null
  errors: string[]
  missingFields: RideInputField[]
}

export function analyzeOfferText(
  text: string,
  settings: AppSettings,
  metadata: AnalysisMetadata,
): AnalyzeOfferResult {
  const parsed = parseOfferText(text, settings.preferredDistanceMode)
  const errors = validateRideInput(parsed.input, settings.costPerKm)

  if (errors.length > 0 || settings.costPerKm === null) {
    return {
      draft: parsed.input,
      analysis: null,
      errors,
      missingFields: parsed.missingFields,
    }
  }

  return {
    draft: parsed.input,
    analysis: calculateRideAnalysis(
      parsed.input,
      { ...settings, costPerKm: settings.costPerKm },
      metadata,
    ),
    errors: [],
    missingFields: [],
  }
}
