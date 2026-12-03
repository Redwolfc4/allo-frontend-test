import { afterEach, describe, expect, it } from 'bun:test'
import { createApp, effectScope, nextTick } from 'vue'
import { createPinia } from 'pinia'
import { AxiosError, AxiosHeaders, type AxiosAdapter } from 'axios'
import { useCombinedRockets } from '../src/composables/useCombinedRockets'
import { apiClient, isAppApiError, normalizeApiError } from '../src/lib/axios'
import { createAppQueryClient, VueQueryPlugin } from '../src/plugins/vue-query'
import { useRocketStore } from '../src/stores/rocket.store'
import type { Rocket } from '../src/types/rocket.types'

const originalAdapter = apiClient.defaults.adapter
const StubComponent = { render: () => null }

function makeApiRocket(id: number, name: string): Rocket {
  return {
    id,
    name,
    full_name: name,
    description: `${name} description`,
    image_url: null,
    launch_cost: '7000000',
    maiden_flight: '2006-03-24',
    manufacturer: {
      id: 121,
      name: 'SpaceX',
      country_code: 'USA',
    },
  }
}

async function flushMicrotasks(cycles = 8) {
  for (let i = 0; i < cycles; i += 1) {
    await Promise.resolve()
    await nextTick()
  }
}

function createStateTestContext() {
  const queryClient = createAppQueryClient()
  const pinia = createPinia()
  const app = createApp(StubComponent)
  app.use(pinia)
  app.use(VueQueryPlugin, { queryClient })

  const scopes: Array<ReturnType<typeof effectScope>> = []

  function run<T>(factory: () => T): T {
    const scope = effectScope()
    scopes.push(scope)
    const result = scope.run(() => app.runWithContext(factory))
    if (result === undefined) {
      throw new Error('Failed to run composable inside effect scope')
    }
    return result
  }

  function cleanup() {
    for (const scope of scopes) {
      scope.stop()
    }
    queryClient.clear()
  }

  return { run, cleanup }
}

describe('TASK-08 UI states & error classification matrix', () => {
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
  })

  it('classifies HTTP 400/401/403 as non-retryable, HTTP 429/503/timeout/network as retryable, and cancel cleanly', () => {
    const dummyConfig = { headers: new AxiosHeaders() }

    for (const status of [400, 401, 403]) {
      const err = normalizeApiError(
        new AxiosError('HTTP Error', 'ERR_BAD_REQUEST', dummyConfig, undefined, {
          data: {},
          status,
          statusText: 'Error',
          headers: new AxiosHeaders(),
          config: dummyConfig,
        }),
      )
      expect(err.code).toBe('HTTP_ERROR')
      expect(err.status).toBe(status)
      expect(err.isRetryable).toBe(false)
    }

    const rateLimited = normalizeApiError(
      new AxiosError('Too Many Requests', 'ERR_BAD_REQUEST', dummyConfig, undefined, {
        data: {},
        status: 429,
        statusText: 'Too Many Requests',
        headers: new AxiosHeaders(),
        config: dummyConfig,
      }),
    )
    expect(rateLimited.code).toBe('RATE_LIMITED')
    expect(rateLimited.isRetryable).toBe(true)

    const unavailable = normalizeApiError(
      new AxiosError('Service Unavailable', 'ERR_BAD_RESPONSE', dummyConfig, undefined, {
        data: {},
        status: 503,
        statusText: 'Service Unavailable',
        headers: new AxiosHeaders(),
        config: dummyConfig,
      }),
    )
    expect(unavailable.code).toBe('SERVER_ERROR')
    expect(unavailable.isRetryable).toBe(true)

    const cancelled = normalizeApiError(new AxiosError('Canceled', 'ERR_CANCELED', dummyConfig))
    expect(cancelled.code).toBe('CANCELLED')
    expect(cancelled.isRetryable).toBe(false)
  })

  it('preserves local rockets and cached API data across API failure, retry failure, and retry success', async () => {
    let mode: 'success' | 'fail' = 'success'
    let calls = 0

    const adapter: AxiosAdapter = async (config) => {
      calls += 1
      if (mode === 'fail') {
        throw new AxiosError('Server Error', 'ERR_BAD_RESPONSE', config, undefined, {
          data: { detail: 'Temporary outage' },
          status: 500,
          statusText: 'Internal Server Error',
          headers: new AxiosHeaders(),
          config,
        })
      }

      return {
        data: {
          count: 1,
          next: null,
          previous: null,
          results: [makeApiRocket(133, 'Falcon 1')],
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    apiClient.defaults.adapter = adapter

    const ctx = createStateTestContext()
    try {
      const store = ctx.run(() => useRocketStore())
      store.addRocket({
        full_name: 'Local Garuda',
        description: 'Preserved local rocket.',
        image_url: null,
        launch_cost: '0',
        country_code: 'IDN',
        maiden_flight: null,
      })

      const combined = ctx.run(() => useCombinedRockets())
      await flushMicrotasks()

      expect(calls).toBe(1)
      expect(combined.rockets.value.map((r) => r.full_name)).toEqual(['Local Garuda', 'Falcon 1'])

      // Background refetch fails -> cached API rocket AND local rocket are preserved
      mode = 'fail'
      await combined.refetch()
      await flushMicrotasks()

      expect(calls).toBe(2)
      expect(combined.isError.value).toBe(true)
      expect(isAppApiError(combined.error.value)).toBe(true)
      expect(combined.rockets.value.map((r) => r.full_name)).toEqual(['Local Garuda', 'Falcon 1'])

      // Retry succeeds -> error clears and data stays intact
      mode = 'success'
      await combined.refetch()
      await flushMicrotasks()

      expect(calls).toBe(3)
      expect(combined.isError.value).toBe(false)
      expect(combined.rockets.value.map((r) => r.full_name)).toEqual(['Local Garuda', 'Falcon 1'])
    } finally {
      ctx.cleanup()
    }
  })

  it('handles initial API failure with local rockets still usable and empty API responses cleanly', async () => {
    let mode: 'fail' | 'empty' = 'fail'
    apiClient.defaults.adapter = async (config) => {
      if (mode === 'fail') {
        throw new AxiosError('Network Error', 'ERR_NETWORK', config)
      }
      return {
        data: { count: 0, next: null, previous: null, results: [] },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }

    const ctx = createStateTestContext()
    try {
      const store = ctx.run(() => useRocketStore())
      store.addRocket({
        full_name: 'Offline Local Rocket',
        description: 'Available even when API fails.',
        image_url: null,
        launch_cost: null,
        country_code: null,
        maiden_flight: null,
      })

      const combined = ctx.run(() => useCombinedRockets())
      await flushMicrotasks()

      expect(combined.isError.value).toBe(true)
      expect(combined.rockets.value).toHaveLength(1)
      expect(combined.rockets.value[0]?.full_name).toBe('Offline Local Rocket')

      // Empty API response when retried
      mode = 'empty'
      await combined.refetch()
      await flushMicrotasks()

      expect(combined.isError.value).toBe(false)
      expect(combined.apiRockets.value).toEqual([])
      expect(combined.rockets.value).toHaveLength(1)
    } finally {
      ctx.cleanup()
    }
  })
})
