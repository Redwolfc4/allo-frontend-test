import { afterEach, describe, expect, it } from 'bun:test'
import { AxiosError, AxiosHeaders, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios'
import { apiClient, AppApiError, isAppApiError, normalizeApiError } from '../src/lib/axios'
import {
  DEFAULT_ROCKET_PAGE_LIMIT,
  getRocketById,
  getRockets,
  parseNextOffset,
} from '../src/services/rocket.service'

const originalAdapter = apiClient.defaults.adapter

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
})

function setMockAdapter(adapter: AxiosAdapter) {
  apiClient.defaults.adapter = adapter
}

function makeAxiosError(
  message: string,
  code: string,
  config: InternalAxiosRequestConfig,
  status?: number,
  data?: unknown,
): AxiosError {
  const response =
    status !== undefined
      ? {
          data: data ?? {},
          status,
          statusText: String(status),
          headers: new AxiosHeaders(),
          config,
        }
      : undefined

  return new AxiosError(message, code, config, undefined, response)
}

describe('rocket.service', () => {
  it('fetches SpaceX rocket list with required LL2 2.2.0 params and no auth header', async () => {
    let capturedConfig: InternalAxiosRequestConfig | undefined

    setMockAdapter(async (config) => {
      capturedConfig = config
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: {
          count: 1,
          next: null,
          previous: null,
          results: [
            {
              id: 164,
              name: 'Falcon 9',
              full_name: 'Falcon 9 Block 5',
              description: 'Medium-lift orbital launch vehicle.',
              image_url: 'https://example.com/falcon9.jpg',
              launch_cost: '52000000',
              maiden_flight: '2018-05-11',
              manufacturer: {
                id: 121,
                name: 'SpaceX',
                country_code: 'USA',
              },
            },
          ],
        },
      }
    })

    const result = await getRockets()

    expect(capturedConfig?.method).toBe('get')
    expect(capturedConfig?.baseURL).toBe('https://lldev.thespacedevs.com/2.2.0')
    expect(capturedConfig?.url).toBe('/config/launcher/')
    expect(capturedConfig?.timeout).toBe(15_000)
    expect(capturedConfig?.params).toEqual({
      manufacturer__name: 'SpaceX',
      mode: 'detailed',
      limit: DEFAULT_ROCKET_PAGE_LIMIT,
      offset: 0,
    })
    expect(capturedConfig?.headers?.get('Authorization')).toBeUndefined()
    expect(result.count).toBe(1)
    expect(result.results).toHaveLength(1)
    expect(result.results[0]).toEqual({
      id: 164,
      name: 'Falcon 9',
      full_name: 'Falcon 9 Block 5',
      description: 'Medium-lift orbital launch vehicle.',
      image_url: 'https://example.com/falcon9.jpg',
      launch_cost: '52000000',
      maiden_flight: '2018-05-11',
      manufacturer: {
        id: 121,
        name: 'SpaceX',
        country_code: 'USA',
      },
    })
  })

  it('handles empty rocket list responses cleanly', async () => {
    setMockAdapter(async (config) => ({
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
      data: {
        count: 0,
        next: null,
        previous: null,
        results: [],
      },
    }))

    const result = await getRockets()

    expect(result).toEqual({
      count: 0,
      next: null,
      previous: null,
      results: [],
    })
  })

  it('preserves null and normalizes missing optional fields without inventing fake values', async () => {
    setMockAdapter(async (config) => ({
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
      data: {
        count: 2,
        next: null,
        previous: null,
        results: [
          {
            id: 522,
            name: 'Starship V3',
            full_name: 'Starship V3',
            description: '',
            image_url: null,
            launch_cost: null,
            maiden_flight: null,
            manufacturer: {
              id: 121,
              name: 'SpaceX',
            },
          },
          {
            id: 999,
            manufacturer: null,
          },
        ],
      },
    }))

    const result = await getRockets()

    expect(result.results[0]).toEqual({
      id: 522,
      name: 'Starship V3',
      full_name: 'Starship V3',
      description: '',
      image_url: null,
      launch_cost: null,
      maiden_flight: null,
      manufacturer: {
        id: 121,
        name: 'SpaceX',
        country_code: null,
      },
    })
    expect(result.results[1]).toEqual({
      id: 999,
      name: null,
      full_name: null,
      description: null,
      image_url: null,
      launch_cost: null,
      maiden_flight: null,
      manufacturer: null,
    })
  })

  it('fetches rocket detail by valid numeric or string ID with mode=detailed', async () => {
    let capturedConfig: InternalAxiosRequestConfig | undefined

    setMockAdapter(async (config) => {
      capturedConfig = config
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: {
          id: 133,
          name: 'Falcon 1',
          full_name: 'Falcon 1',
          description: 'First orbital rocket by SpaceX.',
          image_url: null,
          launch_cost: '7000000',
          maiden_flight: '2006-03-24',
          manufacturer: {
            id: 121,
            name: 'SpaceX',
            country_code: 'USA',
          },
        },
      }
    })

    const rocket = await getRocketById(' 133 ')

    expect(capturedConfig?.url).toBe('/config/launcher/133/')
    expect(capturedConfig?.params).toEqual({ mode: 'detailed' })
    expect(rocket.id).toBe(133)
    expect(rocket.launch_cost).toBe('7000000')
    expect(rocket.image_url).toBeNull()
  })

  it('rejects invalid rocket IDs locally without calling the API', async () => {
    let adapterCalled = false
    setMockAdapter(async (config) => {
      adapterCalled = true
      return { status: 200, statusText: 'OK', headers: new AxiosHeaders(), config, data: {} }
    })

    const invalidIds: Array<number | string> = [0, -1, 1.5, Number.NaN, '', 'abc', '12/../../hack']

    for (const invalidId of invalidIds) {
      let caught: unknown
      try {
        await getRocketById(invalidId)
      } catch (error) {
        caught = error
      }

      expect(isAppApiError(caught)).toBe(true)
      expect((caught as AppApiError).code).toBe('INVALID_ID')
      expect((caught as AppApiError).status).toBeNull()
      expect((caught as AppApiError).isRetryable).toBe(false)
    }

    expect(adapterCalled).toBe(false)
  })

  it('normalizes HTTP 404, 429, and 5xx responses while preserving status', async () => {
    const cases = [
      { status: 404, detail: 'Not found.', code: 'NOT_FOUND', isRetryable: false },
      { status: 429, detail: 'Request was throttled.', code: 'RATE_LIMITED', isRetryable: true },
      { status: 500, detail: 'Internal Server Error', code: 'SERVER_ERROR', isRetryable: true },
      { status: 503, detail: undefined, code: 'SERVER_ERROR', isRetryable: true },
    ] as const

    for (const testCase of cases) {
      setMockAdapter(async (config) => {
        throw makeAxiosError(
          `HTTP ${testCase.status}`,
          AxiosError.ERR_BAD_RESPONSE,
          config,
          testCase.status,
          testCase.detail ? { detail: testCase.detail } : {},
        )
      })

      let caught: unknown
      try {
        await getRockets()
      } catch (error) {
        caught = error
      }

      expect(isAppApiError(caught)).toBe(true)
      const apiError = caught as AppApiError
      expect(apiError.code).toBe(testCase.code)
      expect(apiError.status).toBe(testCase.status)
      expect(apiError.isRetryable).toBe(testCase.isRetryable)
      if (testCase.detail) {
        expect(apiError.message).toBe(testCase.detail)
      }
    }
  })

  it('normalizes timeout and network errors as retryable', async () => {
    setMockAdapter(async (config) => {
      throw makeAxiosError('timeout of 15000ms exceeded', AxiosError.ECONNABORTED, config)
    })

    await expect(getRockets()).rejects.toMatchObject({
      name: 'AppApiError',
      code: 'TIMEOUT',
      status: null,
      isRetryable: true,
    })

    setMockAdapter(async (config) => {
      throw makeAxiosError('Network Error', AxiosError.ERR_NETWORK, config)
    })

    await expect(getRocketById(164)).rejects.toMatchObject({
      name: 'AppApiError',
      code: 'NETWORK_ERROR',
      status: null,
      isRetryable: true,
    })
  })

  it('supports request cancellation via AbortSignal', async () => {
    const controller = new AbortController()

    setMockAdapter(
      (config) =>
        new Promise((_resolve, reject) => {
          const signal = config.signal
          if (signal?.aborted) {
            reject(makeAxiosError('canceled', AxiosError.ERR_CANCELED, config))
            return
          }
          signal?.addEventListener?.('abort', () => {
            reject(makeAxiosError('canceled', AxiosError.ERR_CANCELED, config))
          })
        }),
    )

    const requestPromise = getRockets(controller.signal)
    controller.abort()

    await expect(requestPromise).rejects.toMatchObject({
      name: 'AppApiError',
      code: 'CANCELLED',
      status: null,
      isRetryable: false,
    })
  })

  it('raises VALIDATION_ERROR when API returns malformed response structure', async () => {
    setMockAdapter(async (config) => ({
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
      data: { unexpected: true },
    }))

    await expect(getRockets()).rejects.toMatchObject({
      name: 'AppApiError',
      code: 'VALIDATION_ERROR',
      status: null,
      isRetryable: false,
    })
  })

  it('handles direct error normalization safely', () => {
    const existing = new AppApiError({
      code: 'NOT_FOUND',
      message: 'Missing',
      status: 404,
      isRetryable: false,
    })
    expect(normalizeApiError(existing)).toBe(existing)

    const generic = normalizeApiError(new Error('Boom'))
    expect(generic.code).toBe('UNKNOWN_ERROR')
    expect(generic.message).toBe('Boom')
    expect(generic.isRetryable).toBe(false)

    const nonError = normalizeApiError('unexpected string error')
    expect(nonError.code).toBe('UNKNOWN_ERROR')
    expect(nonError.status).toBeNull()
  })

  it('forwards custom limit, offset, and signal for paginated rocket list requests', async () => {
    let capturedConfig: InternalAxiosRequestConfig | undefined
    const controller = new AbortController()

    setMockAdapter(async (config) => {
      capturedConfig = config
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: {
          count: 13,
          next: 'https://lldev.thespacedevs.com/2.2.0/config/launcher/?limit=6&manufacturer__name=SpaceX&mode=detailed&offset=12',
          previous:
            'https://lldev.thespacedevs.com/2.2.0/config/launcher/?limit=6&manufacturer__name=SpaceX&mode=detailed',
          results: [],
        },
      }
    })

    await getRockets({ limit: 4, offset: 8, signal: controller.signal })

    expect(capturedConfig?.params).toEqual({
      manufacturer__name: 'SpaceX',
      mode: 'detailed',
      limit: 4,
      offset: 8,
    })
    expect(capturedConfig?.signal).toBe(controller.signal)
  })

  it('parses next pagination offset safely from API next URLs', () => {
    expect(
      parseNextOffset(
        'https://lldev.thespacedevs.com/2.2.0/config/launcher/?limit=6&manufacturer__name=SpaceX&mode=detailed&offset=6',
      ),
    ).toBe(6)
    expect(parseNextOffset('https://example.com/api?offset=0')).toBe(0)
    expect(parseNextOffset(null)).toBeUndefined()
    expect(parseNextOffset('')).toBeUndefined()
    expect(parseNextOffset('not-a-valid-url')).toBeUndefined()
    expect(parseNextOffset('https://example.com/api?offset=-5')).toBeUndefined()
    expect(parseNextOffset('https://example.com/api?offset=abc')).toBeUndefined()
  })
})
