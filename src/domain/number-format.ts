export function parsePtBrNumber(value: string): number | null {
  const compact = value
    .replace(/R\$/gi, '')
    .replace(/\s/g, '')
    .replace(/[^0-9,.-]/g, '')

  if (!compact || compact === '-' || compact === ',' || compact === '.') return null

  const lastComma = compact.lastIndexOf(',')
  const lastDot = compact.lastIndexOf('.')
  let normalized = compact

  if (lastComma > lastDot) {
    normalized = compact.replace(/\./g, '').replace(',', '.')
  } else if (lastDot > lastComma && lastComma >= 0) {
    normalized = compact.replace(/,/g, '')
  } else if (lastComma >= 0) {
    normalized = compact.replace(',', '.')
  } else if (/^-?\d{1,3}(?:\.\d{3})+$/.test(compact)) {
    normalized = compact.replace(/\./g, '')
  }

  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatDecimal(value: number, digits: number): string {
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatDuration(totalMinutes: number): string {
  const minutes = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(minutes / 60)
  const remainder = minutes % 60

  return hours > 0 ? `${hours}h${String(remainder).padStart(2, '0')}m` : `${remainder}min`
}
