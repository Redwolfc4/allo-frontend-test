export type ApiErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'CANCELLED'
  | 'INVALID_ID'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'HTTP_ERROR'
  | 'VALIDATION_ERROR'
  | 'UNKNOWN_ERROR'

export interface ApiError {
  name: string
  message: string
  code: ApiErrorCode
  status: number | null
  isRetryable: boolean
  details?: unknown
}

export interface Manufacturer {
  id: number
  name: string | null
  country_code: string | null
}

export interface Rocket {
  id: number
  name: string | null
  full_name: string | null
  description: string | null
  image_url: string | null
  launch_cost: string | null
  maiden_flight: string | null
  manufacturer: Manufacturer | null
}

export interface RocketListResponse {
  count: number
  next: string | null
  previous: string | null
  results: Rocket[]
}

export type RocketSource = 'api' | 'local'

export type LocalRocketId = `local-${string}`

export type RocketId = number | LocalRocketId

export interface LocalRocketInput {
  full_name: string
  description?: string | null
  image_url?: string | null
  launch_cost?: string | null
  maiden_flight?: string | null
  country_code?: string | null
}

export interface ApiRocketItem extends Rocket {
  source: 'api'
}

export interface LocalRocket extends Omit<Rocket, 'id'> {
  id: LocalRocketId
  source: 'local'
}

export type CombinedRocket = ApiRocketItem | LocalRocket
