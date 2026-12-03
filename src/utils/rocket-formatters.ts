import type { CombinedRocket } from '../types/rocket.types'

function normalizeText(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function getRocketDisplayName(rocket: Pick<CombinedRocket, 'full_name' | 'name'>): string {
  return normalizeText(rocket.full_name) ?? normalizeText(rocket.name) ?? 'Unknown Rocket'
}

export function getRocketDisplayDescription(description: string | null | undefined): string {
  return normalizeText(description) ?? 'Description is not available.'
}

export function getRocketImageUrl(imageUrl: string | null | undefined): string | null {
  const normalized = normalizeText(imageUrl)
  if (!normalized) {
    return null
  }

  try {
    const parsed = new URL(normalized)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return normalized
    }
  } catch {
    return null
  }

  return null
}

export function formatRocketCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'Rocket' : 'Rockets'}`
}

export function formatFilteredRocketCountLabel(filteredCount: number, totalCount: number): string {
  const noun = totalCount === 1 ? 'rocket' : 'rockets'
  return `Showing ${filteredCount} of ${totalCount} ${noun}`
}

const COUNTRY_NAME_MAP: Readonly<Record<string, string>> = {
  AUS: 'Australia',
  BRA: 'Brazil',
  CAN: 'Canada',
  CHE: 'Switzerland',
  CHN: 'China',
  DEU: 'Germany',
  ESP: 'Spain',
  FRA: 'France',
  GBR: 'United Kingdom',
  IDN: 'Indonesia',
  IND: 'India',
  ITA: 'Italy',
  JPN: 'Japan',
  KOR: 'South Korea',
  NLD: 'Netherlands',
  NZL: 'New Zealand',
  RUS: 'Russia',
  SWE: 'Sweden',
  USA: 'United States',
}

const numberFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 20,
})

const maidenFlightFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * Formats Launch Library 2 `launch_cost` using `Rp` as the default fallback currency prefix
 * because LL2 v2.2.0 does not return a currency field in the rocket payload.
 */
export function formatLaunchCost(value: string | number | null | undefined): string {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0) {
      return 'Not available'
    }
    return `Rp ${numberFormatter.format(value)}`
  }

  const normalized = normalizeText(value)
  if (!normalized) {
    return 'Not available'
  }

  if (/^\d+$/.test(normalized)) {
    return `Rp ${new Intl.NumberFormat('en-US').format(BigInt(normalized))}`
  }

  if (/^\d+\.\d+$/.test(normalized)) {
    const parsed = Number(normalized)
    if (!Number.isFinite(parsed) || parsed < 0) {
      return 'Not available'
    }
    return `Rp ${numberFormatter.format(parsed)}`
  }

  return 'Not available'
}

export function formatCountryCode(countryCode: string | null | undefined): string {
  const normalized = normalizeText(countryCode)
  if (!normalized) {
    return 'Not available'
  }

  const upper = normalized.toUpperCase()
  return COUNTRY_NAME_MAP[upper] ?? upper
}

export function formatMaidenFlight(value: string | null | undefined): string {
  const normalized = normalizeText(value)
  if (!normalized) {
    return 'Not available'
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized)
  if (!match) {
    return 'Not available'
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  const utcDate = new Date(Date.UTC(year, month - 1, day))
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return 'Not available'
  }

  return maidenFlightFormatter.format(utcDate)
}

export function formatTextOrFallback(
  value: string | null | undefined,
  fallback = 'Not available',
): string {
  return normalizeText(value) ?? fallback
}

export function formatCountValue(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 'Not available'
  }
  return numberFormatter.format(value)
}

export function formatMetricValue(value: number | null | undefined, unit: string): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 'Not available'
  }
  return `${numberFormatter.format(value)} ${unit}`
}

export function formatStageRange(
  minStage: number | null | undefined,
  maxStage: number | null | undefined,
): string {
  const hasMin = typeof minStage === 'number' && Number.isFinite(minStage) && minStage > 0
  const hasMax = typeof maxStage === 'number' && Number.isFinite(maxStage) && maxStage > 0

  if (!hasMin && !hasMax) {
    return 'Not available'
  }
  if (hasMin && hasMax) {
    return minStage === maxStage ? `${minStage}` : `${minStage} – ${maxStage}`
  }
  return `${hasMin ? minStage : maxStage}`
}

export function getSafeExternalUrl(url: string | null | undefined): string | null {
  return getRocketImageUrl(url)
}
