import type { DistanceMode, Platform, RideInput } from '../models'
import { extractNinetyNine } from './ninety-nine'
import { normalizeOcrText } from './normalize-ocr'
import { detectPlatform } from './platform'
import { extractUber } from './uber'

export type RideInputField = Exclude<keyof RideInput, 'platform' | 'distanceMode'>

export interface ParsedOffer {
  input: RideInput
  missingFields: RideInputField[]
  sourceText: string
}

export function parseOfferText(rawText: string, preferredMode: DistanceMode): ParsedOffer {
  const sourceText = normalizeOcrText(rawText)
  const platform: Platform = detectPlatform(sourceText)
  const extracted = platform === '99' ? extractNinetyNine(sourceText) : extractUber(sourceText)
  const pickup = extracted.segments[0]
  const trip = extracted.segments[1]

  const input: RideInput = {
    platform,
    offerValue: extracted.offerValue ?? Number.NaN,
    pickupDistanceKm: pickup?.distanceKm ?? Number.NaN,
    pickupTimeMinutes: pickup?.timeMinutes ?? Number.NaN,
    tripDistanceKm: trip?.distanceKm ?? Number.NaN,
    tripTimeMinutes: trip?.timeMinutes ?? Number.NaN,
    distanceMode: preferredMode,
  }

  const numericFields: RideInputField[] = [
    'offerValue',
    'pickupDistanceKm',
    'pickupTimeMinutes',
    'tripDistanceKm',
    'tripTimeMinutes',
  ]

  return {
    input,
    missingFields: numericFields.filter((field) => !Number.isFinite(input[field])),
    sourceText,
  }
}
