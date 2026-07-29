export interface LocationLike {
  hash: string
  pathname: string
  search: string
}

export interface HistoryLike {
  replaceState(data: unknown, unused: string, url?: string): void
}

export function consumeImportFragment(
  location: LocationLike,
  history: HistoryLike,
): string | null {
  const encoded = location.hash.match(/^#import=(.*)$/s)?.[1]
  if (encoded === undefined) return null

  let decoded: string | null
  try {
    decoded = decodeURIComponent(encoded)
  } catch {
    decoded = null
  }

  history.replaceState(null, '', `${location.pathname}${location.search}`)
  return decoded
}
