import axios, { AxiosError, type AxiosInstance } from 'axios'
import { ZodError } from 'zod'
import { env } from './env'
import type { ApiError, ApiErrorCode } from '../types/rocket.types'

const DEFAULT_TIMEOUT_MS = 15_000

export interface AppApiErrorOptions {
  message: string
  code: ApiErrorCode
  status?: number | null
  isRetryable: boolean
  details?: unknown
}

export class AppApiError extends Error implements ApiError {
  readonly code: ApiErrorCode
  readonly status: number | null
  readonly isRetryable: boolean
  readonly details?: unknown

  constructor({ message, code, status = null, isRetryable, details }: AppApiErrorOptions) {
    super(message)
    this.name = 'AppApiError'
    this.code = code
    this.status = status
    this.isRetryable = isRetryable
    this.details = details
  }
}

export function isAppApiError(error: unknown): error is AppApiError {
  return error instanceof AppApiError
}

function classifyHttpError(status: number, responseMessage?: string): AppApiErrorOptions {
  if (status === 404) {
    return {
      code: 'NOT_FOUND',
      status,
      message: responseMessage || 'Requested resource was not found.',
      isRetryable: false,
    }
  }

  if (status === 429) {
    return {
      code: 'RATE_LIMITED',
      status,
      message: responseMessage || 'API rate limit exceeded. Please wait before retrying.',
      isRetryable: true,
    }
  }

  if (status >= 500) {
    return {
      code: 'SERVER_ERROR',
      status,
      message: responseMessage || 'The server encountered an error. Please try again.',
      isRetryable: true,
    }
  }

  return {
    code: 'HTTP_ERROR',
    status,
    message: responseMessage || `Request failed with status ${status}.`,
    isRetryable: false,
  }
}

function extractResponseDetail(data: unknown): string | undefined {
  if (typeof data === 'object' && data !== null && 'detail' in data) {
    const detail = (data as { detail?: unknown }).detail
    if (typeof detail === 'string' && detail.trim().length > 0) {
      return detail
    }
  }

  return undefined
}

export function normalizeApiError(error: unknown): AppApiError {
  if (isAppApiError(error)) {
    return error
  }

  if (error instanceof ZodError) {
    return new AppApiError({
      code: 'VALIDATION_ERROR',
      message: 'Received an unexpected response format from the API.',
      isRetryable: false,
      details: error.issues,
    })
  }

  if (axios.isCancel(error) || (error instanceof AxiosError && error.code === 'ERR_CANCELED')) {
    return new AppApiError({
      code: 'CANCELLED',
      message: 'Request was cancelled.',
      isRetryable: false,
    })
  }

  if (error instanceof AxiosError) {
    if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
      return new AppApiError({
        code: 'TIMEOUT',
        message: 'Request timed out. Please try again.',
        isRetryable: true,
      })
    }

    if (error.response) {
      const responseMessage = extractResponseDetail(error.response.data)
      return new AppApiError(classifyHttpError(error.response.status, responseMessage))
    }

    return new AppApiError({
      code: 'NETWORK_ERROR',
      message: 'Network error occurred while contacting the API. Check your connection.',
      isRetryable: true,
    })
  }

  if (error instanceof Error) {
    return new AppApiError({
      code: 'UNKNOWN_ERROR',
      message: error.message || 'An unexpected error occurred.',
      isRetryable: false,
    })
  }

  return new AppApiError({
    code: 'UNKNOWN_ERROR',
    message: 'An unexpected error occurred.',
    isRetryable: false,
    details: error,
  })
}

export function createApiClient(): AxiosInstance {
  const client = axios.create({
    baseURL: env.VITE_API_BASE_URL,
    timeout: DEFAULT_TIMEOUT_MS,
    headers: {
      Accept: 'application/json',
    },
  })

  client.interceptors.response.use(
    (response) => response,
    (error: unknown) => Promise.reject(normalizeApiError(error)),
  )

  return client
}

export const apiClient = createApiClient()
