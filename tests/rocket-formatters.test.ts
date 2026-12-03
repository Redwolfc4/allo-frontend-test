import { describe, expect, it } from 'bun:test'
import {
  formatCountryCode,
  formatCountValue,
  formatLaunchCost,
  formatMaidenFlight,
  formatMetricValue,
  formatRocketCountLabel,
  formatStageRange,
  formatTextOrFallback,
  getRocketDisplayDescription,
  getRocketDisplayName,
  getRocketImageUrl,
  getSafeExternalUrl,
} from '../src/utils/rocket-formatters'

describe('rocket-formatters', () => {
  it('falls back from full_name to name to Unknown Rocket cleanly', () => {
    expect(getRocketDisplayName({ full_name: 'Falcon 9 Block 5', name: 'Falcon 9' })).toBe(
      'Falcon 9 Block 5',
    )
    expect(getRocketDisplayName({ full_name: '   ', name: 'Falcon 9' })).toBe('Falcon 9')
    expect(getRocketDisplayName({ full_name: null, name: '  Starship  ' })).toBe('Starship')
    expect(getRocketDisplayName({ full_name: null, name: null })).toBe('Unknown Rocket')
    expect(getRocketDisplayName({ full_name: '', name: '   ' })).toBe('Unknown Rocket')
  })

  it('returns fallback description when null, undefined, empty, or whitespace-only', () => {
    expect(getRocketDisplayDescription('Orbital rocket')).toBe('Orbital rocket')
    expect(getRocketDisplayDescription(null)).toBe('Description is not available.')
    expect(getRocketDisplayDescription(undefined)).toBe('Description is not available.')
    expect(getRocketDisplayDescription('')).toBe('Description is not available.')
    expect(getRocketDisplayDescription('   \n\t  ')).toBe('Description is not available.')
  })

  it('normalizes image URLs to null when missing, blank, or using unsupported protocols', () => {
    expect(getRocketImageUrl(' https://example.com/rocket.jpg ')).toBe(
      'https://example.com/rocket.jpg',
    )
    expect(getRocketImageUrl('http://example.com/rocket.png')).toBe('http://example.com/rocket.png')
    expect(getRocketImageUrl('javascript:alert(1)')).toBeNull()
    expect(getRocketImageUrl('ftp://example.com/rocket.jpg')).toBeNull()
    expect(getRocketImageUrl('not-a-valid-url')).toBeNull()
    expect(getRocketImageUrl(null)).toBeNull()
    expect(getRocketImageUrl(undefined)).toBeNull()
    expect(getRocketImageUrl('')).toBeNull()
    expect(getRocketImageUrl('   ')).toBeNull()
  })

  it('formats rocket count labels for singular and plural counts', () => {
    expect(formatRocketCountLabel(0)).toBe('0 Rockets')
    expect(formatRocketCountLabel(1)).toBe('1 Rocket')
    expect(formatRocketCountLabel(13)).toBe('13 Rockets')
  })

  it('formats valid, zero, and large launch costs with Rp fallback currency and handles invalid values', () => {
    expect(formatLaunchCost('7000000')).toBe('Rp 7,000,000')
    expect(formatLaunchCost('52000000')).toBe('Rp 52,000,000')
    expect(formatLaunchCost('0')).toBe('Rp 0')
    expect(formatLaunchCost(0)).toBe('Rp 0')
    expect(formatLaunchCost('9007199254740993123')).toBe('Rp 9,007,199,254,740,993,123')
    expect(formatLaunchCost('1500000.5')).toBe('Rp 1,500,000.5')
    expect(formatLaunchCost(null)).toBe('Not available')
    expect(formatLaunchCost(undefined)).toBe('Not available')
    expect(formatLaunchCost('')).toBe('Not available')
    expect(formatLaunchCost('   ')).toBe('Not available')
    expect(formatLaunchCost('-100')).toBe('Not available')
    expect(formatLaunchCost('invalid')).toBe('Not available')
    expect(formatLaunchCost(Number.NaN)).toBe('Not available')
    expect(formatLaunchCost(Number.POSITIVE_INFINITY)).toBe('Not available')
  })

  it('formats known alpha-3 country codes, preserves unknown codes, and handles missing values', () => {
    expect(formatCountryCode('USA')).toBe('United States')
    expect(formatCountryCode('idn')).toBe('Indonesia')
    expect(formatCountryCode(' GBR ')).toBe('United Kingdom')
    expect(formatCountryCode('XYZ')).toBe('XYZ')
    expect(formatCountryCode(null)).toBe('Not available')
    expect(formatCountryCode(undefined)).toBe('Not available')
    expect(formatCountryCode('')).toBe('Not available')
    expect(formatCountryCode('   ')).toBe('Not available')
  })

  it('formats ISO maiden_flight dates in UTC without timezone drift and rejects invalid dates', () => {
    expect(formatMaidenFlight('2006-03-24')).toBe('March 24, 2006')
    expect(formatMaidenFlight('2026-12-01')).toBe('December 1, 2026')
    expect(formatMaidenFlight('2026-02-30')).toBe('Not available')
    expect(formatMaidenFlight('invalid-date')).toBe('Not available')
    expect(formatMaidenFlight(null)).toBe('Not available')
    expect(formatMaidenFlight(undefined)).toBe('Not available')
    expect(formatMaidenFlight('')).toBe('Not available')
    expect(formatMaidenFlight('   ')).toBe('Not available')
  })

  it('formats numeric metrics, counts, stage ranges, text fallbacks, and safe external URLs', () => {
    expect(formatMetricValue(22.25, 'm')).toBe('22.25 m')
    expect(formatMetricValue(0, 'kg')).toBe('0 kg')
    expect(formatMetricValue(null, 'kg')).toBe('Not available')
    expect(formatMetricValue(-5, 'kg')).toBe('Not available')

    expect(formatCountValue(5)).toBe('5')
    expect(formatCountValue(0)).toBe('0')
    expect(formatCountValue(null)).toBe('Not available')

    expect(formatStageRange(2, 2)).toBe('2')
    expect(formatStageRange(1, 2)).toBe('1 – 2')
    expect(formatStageRange(null, null)).toBe('Not available')

    expect(formatTextOrFallback('  SpaceX  ')).toBe('SpaceX')
    expect(formatTextOrFallback('   ')).toBe('Not available')

    expect(getSafeExternalUrl('https://www.spacex.com/')).toBe('https://www.spacex.com/')
    expect(getSafeExternalUrl('javascript:alert(1)')).toBeNull()
  })
})
