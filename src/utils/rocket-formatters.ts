import type { CombinedRocket } from '../types/rocket.types'

type NullableText = string | null | undefined
type NullableNumber = number | null | undefined

const NOT_AVAILABLE_LABEL = 'Not available'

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

function normalizeText(value: NullableText): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function isValidNonNegativeNumber(value: NullableNumber): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function normalizeHttpUrl(value: NullableText): string | null {
  const normalized = normalizeText(value)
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

export function getRocketDisplayName(rocket: Pick<CombinedRocket, 'full_name' | 'name'>): string {
  return normalizeText(rocket.full_name) ?? normalizeText(rocket.name) ?? 'Unknown Rocket'
}

export function getRocketDisplayDescription(description: NullableText): string {
  return normalizeText(description) ?? 'Description is not available.'
}

export function getRocketImageUrl(imageUrl: NullableText): string | null {
  return normalizeHttpUrl(imageUrl)
}

export function getSafeExternalUrl(url: NullableText): string | null {
  return normalizeHttpUrl(url)
}

export function formatRocketCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'Rocket' : 'Rockets'}`
}

export function formatFilteredRocketCountLabel(filteredCount: number, totalCount: number): string {
  const noun = totalCount === 1 ? 'rocket' : 'rockets'
  return `Showing ${filteredCount} of ${totalCount} ${noun}`
}

/**
 * Formats Launch Library 2 `launch_cost` using `Rp` as the default fallback currency prefix
 * because LL2 v2.2.0 does not return a currency field in the rocket payload.
 */
export function formatLaunchCost(value: string | NullableNumber): string {
  if (typeof value === 'number') {
    return isValidNonNegativeNumber(value)
      ? `Rp ${numberFormatter.format(value)}`
      : NOT_AVAILABLE_LABEL
  }

  const normalized = normalizeText(value)
  if (!normalized) {
    return NOT_AVAILABLE_LABEL
  }

  if (/^\d+$/.test(normalized)) {
    return `Rp ${new Intl.NumberFormat('en-US').format(BigInt(normalized))}`
  }

  if (/^\d+\.\d+$/.test(normalized)) {
    const parsed = Number(normalized)
    return isValidNonNegativeNumber(parsed)
      ? `Rp ${numberFormatter.format(parsed)}`
      : NOT_AVAILABLE_LABEL
  }

  return NOT_AVAILABLE_LABEL
}

export function formatCountryCode(countryCode: NullableText): string {
  const normalized = normalizeText(countryCode)
  if (!normalized) {
    return NOT_AVAILABLE_LABEL
  }

  const upper = normalized.toUpperCase()
  return COUNTRY_NAME_MAP[upper] ?? upper
}

export function formatMaidenFlight(value: NullableText): string {
  const normalized = normalizeText(value)
  if (!normalized) {
    return NOT_AVAILABLE_LABEL
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized)
  if (!match) {
    return NOT_AVAILABLE_LABEL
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
    return NOT_AVAILABLE_LABEL
  }

  return maidenFlightFormatter.format(utcDate)
}

export function formatTextOrFallback(value: NullableText, fallback = NOT_AVAILABLE_LABEL): string {
  return normalizeText(value) ?? fallback
}

export function formatCountValue(value: NullableNumber): string {
  return isValidNonNegativeNumber(value) ? numberFormatter.format(value) : NOT_AVAILABLE_LABEL
}

export function formatMetricValue(value: NullableNumber, unit: string): string {
  const formatted = formatCountValue(value)
  return formatted === NOT_AVAILABLE_LABEL ? NOT_AVAILABLE_LABEL : `${formatted} ${unit}`
}

export function formatStageRange(minStage: NullableNumber, maxStage: NullableNumber): string {
  const hasMin = isValidNonNegativeNumber(minStage) && minStage > 0
  const hasMax = isValidNonNegativeNumber(maxStage) && maxStage > 0

  if (!hasMin && !hasMax) {
    return NOT_AVAILABLE_LABEL
  }
  if (hasMin && hasMax) {
    return minStage === maxStage ? `${minStage}` : `${minStage} – ${maxStage}`
  }
  return `${hasMin ? minStage : maxStage}`
}
