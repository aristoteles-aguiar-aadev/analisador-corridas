import type { ExtractedOffer } from './uber'
import { extractSegments } from './uber'
import { parsePtBrNumber } from '../number-format'

export function extractNinetyNine(text: string): ExtractedOffer {
  const money = text.match(/R\$\s*([\d.]+(?:,\d{1,2})?)/i)?.[1]

  return {
    offerValue: money ? parsePtBrNumber(money) : null,
    segments: extractSegments(text),
  }
}
