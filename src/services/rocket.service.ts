import { z } from 'zod'
import { apiClient, AppApiError } from '../lib/axios'
import type { Rocket, RocketListResponse } from '../types/rocket.types'

const SPACEX_MANUFACTURER_NAME = 'SpaceX'
const ROCKET_LIST_LIMIT = 20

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

export async function getRockets(signal?: AbortSignal): Promise<RocketListResponse> {
  const response = await apiClient.get<unknown>('/config/launcher/', {
    params: {
      manufacturer__name: SPACEX_MANUFACTURER_NAME,
      mode: 'detailed',
      limit: ROCKET_LIST_LIMIT,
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
