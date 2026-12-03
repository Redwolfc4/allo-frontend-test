import { afterEach, describe, expect, it } from 'bun:test'
import { createApp, effectScope, nextTick, ref } from 'vue'
import { createPinia } from 'pinia'
import { AxiosError, AxiosHeaders, type AxiosAdapter } from 'axios'
import { useRocketDetail } from '../src/composables/useRocketDetail'
import { apiClient } from '../src/lib/axios'
import { createAppQueryClient, VueQueryPlugin } from '../src/plugins/vue-query'
import { useRocketStore } from '../src/stores/rocket.store'
import type { Rocket } from '../src/types/rocket.types'
import {
  formatCountryCode,
  formatLaunchCost,
  formatMaidenFlight,
  getRocketDisplayDescription,
  getRocketDisplayName,
  getRocketImageUrl,
} from '../src/utils/rocket-formatters'

const originalAdapter = apiClient.defaults.adapter
const StubComponent = { render: () => null }

function makeApiRocket(overrides: Partial<Rocket> = {}): Rocket {
  return {
    id: 133,
    name: 'Falcon 1',
    full_name: 'Falcon 1',
    description: 'Falcon 1 was an expendable launch system privately developed by SpaceX.',
    image_url: 'https://example.com/falcon1.jpg',
    launch_cost: '7000000',
    maiden_flight: '2006-03-24',
    manufacturer: {
      id: 121,
      name: 'SpaceX',
      country_code: 'USA',
    },
    ...overrides,
  }
}

async function flushMicrotasks(cycles = 8) {
  for (let i = 0; i < cycles; i += 1) {
    await Promise.resolve()
    await nextTick()
  }
}

function createDetailTestContext() {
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

  return { pinia, queryClient, run, cleanup }
}

describe('Rocket Detail integration & formatters', () => {
  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
  })

  it('loads API rocket detail once, formats all 6 required fields, and reuses fresh cache on revisit', async () => {
    let apiCalls = 0
    const adapter: AxiosAdapter = async (config) => {
      apiCalls += 1
      return {
        data: makeApiRocket(),
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }
    }
    apiClient.defaults.adapter = adapter

    const ctx = createDetailTestContext()
    try {
      const detail = ctx.run(() => useRocketDetail('133'))
      expect(detail.isLoading.value).toBe(true)

      await flushMicrotasks()

      expect(apiCalls).toBe(1)
      expect(detail.isSuccess.value).toBe(true)
      expect(detail.rocket.value).not.toBeNull()

      const rocket = detail.rocket.value!
      expect(getRocketDisplayName(rocket)).toBe('Falcon 1')
      expect(getRocketImageUrl(rocket.image_url)).toBe('https://example.com/falcon1.jpg')
      expect(getRocketDisplayDescription(rocket.description)).toBe(
        'Falcon 1 was an expendable launch system privately developed by SpaceX.',
      )
      expect(formatLaunchCost(rocket.launch_cost)).toBe('Rp 7,000,000')
      expect(formatCountryCode(rocket.manufacturer?.country_code)).toBe('United States')
      expect(formatMaidenFlight(rocket.maiden_flight)).toBe('March 24, 2006')

      // Revisit cached detail -> 0 additional API requests
      const revisit = ctx.run(() => useRocketDetail(133))
      await flushMicrotasks()
      expect(apiCalls).toBe(1)
      expect(revisit.rocket.value?.full_name).toBe('Falcon 1')
    } finally {
      ctx.cleanup()
    }
  })

  it('resolves complete and minimal local rockets from Pinia with zero API requests', async () => {
    let apiCalls = 0
    apiClient.defaults.adapter = async (config) => {
      apiCalls += 1
      return { data: makeApiRocket(), status: 200, statusText: 'OK', headers: {}, config }
    }

    const ctx = createDetailTestContext()
    try {
      const store = ctx.run(() => useRocketStore())
      const fullLocal = store.addRocket({
        full_name: 'Nusantara Explorer',
        description: 'A locally added demonstration rocket.',
        image_url: null,
        launch_cost: '15000000',
        country_code: 'IDN',
        maiden_flight: '2026-12-01',
      })
      const minimalLocal = store.addRocket({
        full_name: 'Minimal Local',
        description: 'Only required fields provided.',
        image_url: null,
        launch_cost: null,
        country_code: null,
        maiden_flight: null,
      })

      const fullDetail = ctx.run(() => useRocketDetail(fullLocal.id))
      await flushMicrotasks()

      expect(apiCalls).toBe(0)
      expect(fullDetail.isSuccess.value).toBe(true)
      expect(getRocketDisplayName(fullDetail.rocket.value!)).toBe('Nusantara Explorer')
      expect(getRocketImageUrl(fullDetail.rocket.value!.image_url)).toBeNull()
      expect(formatLaunchCost(fullDetail.rocket.value!.launch_cost)).toBe('Rp 15,000,000')
      expect(formatCountryCode(fullDetail.rocket.value!.manufacturer?.country_code)).toBe(
        'Indonesia',
      )
      expect(formatMaidenFlight(fullDetail.rocket.value!.maiden_flight)).toBe('December 1, 2026')

      const minimalDetail = ctx.run(() => useRocketDetail(minimalLocal.id))
      await flushMicrotasks()

      expect(apiCalls).toBe(0)
      expect(minimalDetail.isSuccess.value).toBe(true)
      expect(formatLaunchCost(minimalDetail.rocket.value!.launch_cost)).toBe('Not available')
      expect(formatCountryCode(minimalDetail.rocket.value!.manufacturer?.country_code)).toBe(
        'Not available',
      )
      expect(formatMaidenFlight(minimalDetail.rocket.value!.maiden_flight)).toBe('Not available')
    } finally {
      ctx.cleanup()
    }
  })

  it('handles HTTP 404, invalid route IDs, missing local IDs, and retryable API errors properly', async () => {
    let apiCalls = 0
    let shouldFail = true

    apiClient.defaults.adapter = async (config) => {
      apiCalls += 1
      if (config.url?.includes('/999999/')) {
        throw new AxiosError('Not Found', 'ERR_BAD_REQUEST', config, undefined, {
          data: { detail: 'Not found.' },
          status: 404,
          statusText: 'Not Found',
          headers: new AxiosHeaders(),
          config,
        })
      }
      if (shouldFail) {
        throw new AxiosError('Network Error', 'ERR_NETWORK', config)
      }
      return { data: makeApiRocket(), status: 200, statusText: 'OK', headers: {}, config }
    }

    const ctx = createDetailTestContext()
    try {
      // Invalid route ID -> 0 API calls
      const invalid = ctx.run(() => useRocketDetail('not-a-valid-id'))
      await flushMicrotasks()
      expect(apiCalls).toBe(0)
      expect(invalid.isInvalidId.value).toBe(true)
      expect(invalid.isError.value).toBe(true)

      // Missing local ID -> 0 API calls + isNotFound
      const missingLocal = ctx.run(() => useRocketDetail('local-non-existent'))
      await flushMicrotasks()
      expect(apiCalls).toBe(0)
      expect(missingLocal.isNotFound.value).toBe(true)
      expect(missingLocal.isError.value).toBe(true)

      // HTTP 404 -> isNotFound
      const notFoundApi = ctx.run(() => useRocketDetail('999999'))
      await flushMicrotasks()
      expect(apiCalls).toBe(1)
      expect(notFoundApi.isNotFound.value).toBe(true)
      expect(notFoundApi.isError.value).toBe(true)

      // Retryable error + manual refetch
      const retryable = ctx.run(() => useRocketDetail('133'))
      await flushMicrotasks()
      expect(retryable.isError.value).toBe(true)

      shouldFail = false
      await retryable.refetch()
      await flushMicrotasks()
      expect(retryable.isSuccess.value).toBe(true)
      expect(retryable.rocket.value?.full_name).toBe('Falcon 1')
    } finally {
      ctx.cleanup()
    }
  })

  it('prevents stale rocket data when route ID changes rapidly', async () => {
    apiClient.defaults.adapter = (config) =>
      new Promise((resolve, reject) => {
        const signal = config.signal as AbortSignal | undefined
        if (config.url?.includes('/133/')) {
          const onAbort = () => reject(new AxiosError('Canceled', 'ERR_CANCELED', config))
          signal?.addEventListener('abort', onAbort, { once: true })
          return
        }
        resolve({
          data: makeApiRocket({ id: 134, full_name: 'Falcon 9', name: 'Falcon 9' }),
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        })
      })

    const ctx = createDetailTestContext()
    try {
      const idRef = ref('133')
      const detail = ctx.run(() => useRocketDetail(idRef))
      await flushMicrotasks(2)

      idRef.value = '134'
      await flushMicrotasks()

      expect(detail.isSuccess.value).toBe(true)
      expect(detail.rocket.value?.id).toBe(134)
      expect(detail.rocket.value?.full_name).toBe('Falcon 9')
    } finally {
      ctx.cleanup()
    }
  })
})
