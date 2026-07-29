import { parsePtBrNumber } from '../number-format'

export interface Segment {
  timeMinutes: number
  distanceKm: number
}

export interface ExtractedOffer {
  offerValue: number | null
  segments: Segment[]
}

function extractOfferValue(text: string): number | null {
  const money = text.match(/R\$\s*([\d.]+(?:,\d{1,2})?)/i)?.[1]
  return money ? parsePtBrNumber(money) : null
}

export function extractSegments(text: string): Segment[] {
  return [...text.matchAll(/(\d{1,3})\s*min(?:utos?)?[^\d\n]{0,20}([\d.,]+)\s*km/gi)]
    .map((match) => ({
      timeMinutes: Number(match[1]),
      distanceKm: parsePtBrNumber(match[2] ?? '') ?? Number.NaN,
    }))
    .filter((segment) => Number.isFinite(segment.timeMinutes) && Number.isFinite(segment.distanceKm))
}

export function extractUber(text: string): ExtractedOffer {
  return {
    offerValue: extractOfferValue(text),
    segments: extractSegments(text),
  }
}
