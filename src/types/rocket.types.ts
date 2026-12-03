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
  abbrev?: string | null
  type?: string | null
  description?: string | null
  administrator?: string | null
  founding_year?: string | null
  launchers?: string | null
  spacecraft?: string | null
  total_launch_count?: number | null
  successful_launches?: number | null
  failed_launches?: number | null
  pending_launches?: number | null
  attempted_landings?: number | null
  successful_landings?: number | null
  info_url?: string | null
  wiki_url?: string | null
  logo_url?: string | null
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
  family?: string | null
  variant?: string | null
  alias?: string | null
  active?: boolean | null
  reusable?: boolean | null
  min_stage?: number | null
  max_stage?: number | null
  length?: number | null
  diameter?: number | null
  launch_mass?: number | null
  leo_capacity?: number | null
  gto_capacity?: number | null
  to_thrust?: number | null
  apogee?: number | null
  vehicle_range?: number | null
  info_url?: string | null
  wiki_url?: string | null
  total_launch_count?: number | null
  consecutive_successful_launches?: number | null
  successful_launches?: number | null
  failed_launches?: number | null
  pending_launches?: number | null
  attempted_landings?: number | null
  successful_landings?: number | null
  failed_landings?: number | null
  consecutive_successful_landings?: number | null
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
