import type { LocalRocketId } from '../types/rocket.types'

const API_ID_PATTERN = /^[1-9]\d*$/
const LOCAL_ID_PATTERN = /^local-[A-Za-z0-9-]+$/

export type ParsedRocketRouteId =
  | { kind: 'api'; id: number }
  | { kind: 'local'; id: LocalRocketId }
  | { kind: 'invalid'; raw: string }

export function parseRocketRouteId(rawId: unknown): ParsedRocketRouteId {
  if (typeof rawId === 'number') {
    if (Number.isInteger(rawId) && rawId > 0) {
      return { kind: 'api', id: rawId }
    }
    return { kind: 'invalid', raw: String(rawId) }
  }

  const candidate = Array.isArray(rawId) ? (rawId.length === 1 ? rawId[0] : undefined) : rawId
  if (typeof candidate !== 'string') {
    return { kind: 'invalid', raw: '' }
  }

  const trimmed = candidate.trim()

  if (API_ID_PATTERN.test(trimmed)) {
    return { kind: 'api', id: Number(trimmed) }
  }

  if (LOCAL_ID_PATTERN.test(trimmed)) {
    return { kind: 'local', id: trimmed as LocalRocketId }
  }

  return { kind: 'invalid', raw: trimmed }
}

export function normalizeApiRocketId(id: number | string): number | null {
  const parsed = parseRocketRouteId(id)
  return parsed.kind === 'api' ? parsed.id : null
}
