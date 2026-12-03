import { z } from 'zod'
import { apiClient, AppApiError } from '../lib/axios'
import type { Rocket, RocketListResponse } from '../types/rocket.types'

const SPACEX_MANUFACTURER_NAME = 'SpaceX'
export const DEFAULT_ROCKET_PAGE_LIMIT = 20

export interface GetRocketsParams {
  limit?: number
  offset?: number
  signal?: AbortSignal
}

export function parseNextOffset(nextUrl: string | null | undefined): number | undefined {
  if (!nextUrl) {
    return undefined
  }

  try {
    const parsedUrl = new URL(nextUrl)
    const rawOffset = parsedUrl.searchParams.get('offset')
    if (rawOffset === null || !/^\d+$/.test(rawOffset)) {
      return undefined
    }
    return Number(rawOffset)
  } catch {
    return undefined
  }
}

const nullableStringSchema = z
  .string()
  .nullish()
  .transform((value) => value ?? null)

const manufacturerSchema = z.object({
  id: z.number(),
  name: nullableStringSchema,
  country_code: nullableStringSchema,
})

const rocketSchema = z.object({
  id: z.number(),
  name: nullableStringSchema,
  full_name: nullableStringSchema,
  description: nullableStringSchema,
  image_url: nullableStringSchema,
  launch_cost: nullableStringSchema,
  maiden_flight: nullableStringSchema,
  manufacturer: manufacturerSchema.nullish().transform((value) => value ?? null),
})

const rocketListResponseSchema = z.object({
  count: z.number(),
  next: nullableStringSchema,
  previous: nullableStringSchema,
  results: z.array(rocketSchema),
})

function parseRocketId(id: number | string): number {
  if (typeof id === 'number') {
    if (Number.isInteger(id) && id > 0) {
      return id
    }
  } else if (typeof id === 'string') {
    const trimmed = id.trim()
    if (/^[1-9]\d*$/.test(trimmed)) {
      return Number(trimmed)
    }
  }

  throw new AppApiError({
    code: 'INVALID_ID',
    message: 'Rocket ID must be a positive integer.',
    isRetryable: false,
  })
}

export async function getRockets(
  paramsOrSignal?: GetRocketsParams | AbortSignal,
): Promise<RocketListResponse> {
  const params: GetRocketsParams =
    paramsOrSignal instanceof AbortSignal ? { signal: paramsOrSignal } : (paramsOrSignal ?? {})

  const limit = params.limit ?? DEFAULT_ROCKET_PAGE_LIMIT
  const offset = params.offset ?? 0
  const signal = params.signal

  const response = await apiClient.get<unknown>('/config/launcher/', {
    params: {
      manufacturer__name: SPACEX_MANUFACTURER_NAME,
      mode: 'detailed',
      limit,
      offset,
    },
    signal,
  })

  const parsed = rocketListResponseSchema.safeParse(response.data)
  if (!parsed.success) {
    throw new AppApiError({
      code: 'VALIDATION_ERROR',
      message: 'Received invalid rocket list payload from API.',
      isRetryable: false,
      details: parsed.error.issues,
    })
  }

  return parsed.data
}

export async function getRocketById(id: number | string, signal?: AbortSignal): Promise<Rocket> {
  const validId = parseRocketId(id)

  const response = await apiClient.get<unknown>(`/config/launcher/${validId}/`, {
    params: {
      mode: 'detailed',
    },
    signal,
  })

  const parsed = rocketSchema.safeParse(response.data)
  if (!parsed.success) {
    throw new AppApiError({
      code: 'VALIDATION_ERROR',
      message: 'Received invalid rocket detail payload from API.',
      isRetryable: false,
      details: parsed.error.issues,
    })
  }

  return parsed.data
}
