import type { Platform } from '../models'

export function detectPlatform(text: string): Platform {
  if (/\b99\s*(?:pop|moto|plus)?\b/i.test(text)) return '99'
  if (/\buber\s*(?:x|comfort|black|moto)?\b/i.test(text)) return 'uber'
  return 'unknown'
}
