import { afterEach, describe, expect, it } from 'bun:test'
import { createApp, effectScope, nextTick, ref } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import { AxiosError, AxiosHeaders, type AxiosAdapter } from 'axios'
import { useCombinedRockets } from '../src/composables/useCombinedRockets'
import { useRocketDetail } from '../src/composables/useRocketDetail'
import { useRockets } from '../src/composables/useRockets'
import { apiClient, isAppApiError } from '../src/lib/axios'
import {
  createAppQueryClient,
  ROCKET_QUERY_GC_TIME_MS,
  ROCKET_QUERY_STALE_TIME_MS,
  VueQueryPlugin,
} from '../src/plugins/vue-query'
import { useRocketStore } from '../src/stores/rocket.store'
import type { Rocket } from '../src/types/rocket.types'
import { normalizeApiRocketId, parseRocketRouteId } from '../src/utils/rocket-id'
import { rocketKeys } from '../src/utils/rocket-query-keys'

const originalAdapter = apiClient.defaults.adapter
const StubComponent = { render: () => null }

function makeRocket(id: number, fullName: string): Rocket {
  return {
    id,
    name: fullName,
    full_name: fullName,
    description: `${fullName} description`,
    image_url: null,
    launch_cost: id === 133 ? '7000000' : null,
    maiden_flight: id === 133 ? '2006-03-24' : null,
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

function createTestContext() {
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

  return { queryClient, pinia, run, cleanup }
}

const cleanups: Array<() => void> = []

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  while (cleanups.length > 0) {
    const cleanup = cleanups.pop()
    cleanup?.()
  }
})

describe('rocket-id & rocketKeys', () => {
  it('parses API numeric IDs, local IDs, and invalid IDs consistently', () => {
    expect(parseRocketRouteId(133)).toEqual({ kind: 'api', id: 133 })
    expect(parseRocketRouteId(' 133 ')).toEqual({ kind: 'api', id: 133 })
    expect(parseRocketRouteId(['164'])).toEqual({ kind: 'api', id: 164 })
    expect(parseRocketRouteId('local-abc-123')).toEqual({ kind: 'local', id: 'local-abc-123' })

    expect(parseRocketRouteId('0').kind).toBe('invalid')
    expect(parseRocketRouteId('-5').kind).toBe('invalid')
    expect(parseRocketRouteId('1.5').kind).toBe('invalid')
    expect(parseRocketRouteId('abc').kind).toBe('invalid')
    expect(parseRocketRouteId('').kind).toBe('invalid')
    expect(parseRocketRouteId('local-').kind).toBe('invalid')
    expect(parseRocketRouteId(['1', '2']).kind).toBe('invalid')

    expect(normalizeApiRocketId(133)).toBe(133)
    expect(normalizeApiRocketId('133')).toBe(133)
    expect(normalizeApiRocketId('local-1')).toBeNull()
  })

  it('produces identical detail cache keys for numeric and string IDs without list collision', () => {
    expect(rocketKeys.list()).toEqual(['rockets', 'list'])
    expect(rocketKeys.detail(133)).toEqual(['rockets', 'detail', 133])
    expect(rocketKeys.detail('133')).toEqual(['rockets', 'detail', 133])
    expect(rocketKeys.detail(' 133 ')).toEqual(rocketKeys.detail(133))
    expect(() => rocketKeys.detail('abc')).toThrow()
  })

  it('configures rate-limit-friendly QueryClient cache defaults', () => {
    const client = createAppQueryClient()
    const defaults = client.getDefaultOptions().queries

    expect(defaults?.staleTime).toBe(ROCKET_QUERY_STALE_TIME_MS)
    expect(defaults?.gcTime).toBe(ROCKET_QUERY_GC_TIME_MS)
    expect(defaults?.retry).toBe(false)
    expect(defaults?.refetchOnWindowFocus).toBe(false)
    expect(defaults?.refetchOnReconnect).toBe(false)
  })
})

describe('Vue Query & Pinia rocket composables', () => {
  it('fetches list once, reuses fresh cache on revisit, and supports manual refetch', async () => {
    let listRequests = 0
    const mockAdapter: AxiosAdapter = async (config) => {
      if (config.url === '/config/launcher/') {
        listRequests += 1
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: {
            count: 2,
            next: null,
            previous: null,
            results: [makeRocket(133, 'Falcon 1'), makeRocket(164, 'Falcon 9 Block 5')],
          },
        }
      }
      throw new Error(`Unexpected URL: ${config.url}`)
    }
    apiClient.defaults.adapter = mockAdapter

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const firstVisit = ctx.run(() => useRockets())
    await flushMicrotasks()

    expect(listRequests).toBe(1)
    expect(firstVisit.isSuccess.value).toBe(true)
    expect(firstVisit.rockets.value).toHaveLength(2)

    const secondVisit = ctx.run(() => useRockets())
    await flushMicrotasks()

    expect(listRequests).toBe(1)
    expect(secondVisit.rockets.value).toHaveLength(2)

    await secondVisit.refetch()
    expect(listRequests).toBe(2)
  })

  it('reuses fresh detail cache when revisiting detail with numeric or string ID', async () => {
    let detailRequests = 0
    apiClient.defaults.adapter = async (config) => {
      detailRequests += 1
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: makeRocket(133, 'Falcon 1'),
      }
    }

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const firstDetail = ctx.run(() => useRocketDetail(133))
    await flushMicrotasks()

    expect(detailRequests).toBe(1)
    expect(firstDetail.rocket.value?.full_name).toBe('Falcon 1')

    const secondDetail = ctx.run(() => useRocketDetail('133'))
    await flushMicrotasks()

    expect(detailRequests).toBe(1)
    expect(secondDetail.rocket.value?.full_name).toBe('Falcon 1')
  })

  it('combines Pinia local rockets and API rockets reactively without extra API requests', async () => {
    let listRequests = 0
    apiClient.defaults.adapter = async (config) => {
      listRequests += 1
      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: {
          count: 1,
          next: null,
          previous: null,
          results: [makeRocket(133, 'Falcon 1')],
        },
      }
    }

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const combined = ctx.run(() => useCombinedRockets())
    const store = ctx.run(() => useRocketStore())
    await flushMicrotasks()

    expect(listRequests).toBe(1)
    expect(combined.rockets.value.map((r) => r.id)).toEqual([133])

    const added = store.addRocket({ full_name: 'Nusantara I' })
    await flushMicrotasks()

    expect(listRequests).toBe(1)
    expect(combined.rockets.value).toHaveLength(2)
    expect(combined.rockets.value[0]?.id).toBe(added.id)
    expect(combined.rockets.value[0]?.source).toBe('local')
    expect(combined.rockets.value[1]?.source).toBe('api')
  })

  it('resolves local rocket detail from Pinia with zero API requests and handles missing local IDs', async () => {
    let apiRequests = 0
    apiClient.defaults.adapter = async (config) => {
      apiRequests += 1
      return { status: 200, statusText: 'OK', headers: new AxiosHeaders(), config, data: {} }
    }

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const store = ctx.run(() => useRocketStore())
    const local = store.addRocket({ full_name: 'Garuda Rocket', country_code: 'IDN' })

    const routeId = ref<string>(local.id)
    const detail = ctx.run(() => useRocketDetail(routeId))
    await flushMicrotasks()

    expect(apiRequests).toBe(0)
    expect(detail.isLocalId.value).toBe(true)
    expect(detail.isLoading.value).toBe(false)
    expect(detail.isSuccess.value).toBe(true)
    expect(detail.rocket.value?.full_name).toBe('Garuda Rocket')

    await detail.refetch()
    expect(apiRequests).toBe(0)

    routeId.value = 'local-unknown-id'
    await flushMicrotasks()

    expect(apiRequests).toBe(0)
    expect(detail.rocket.value).toBeNull()
    expect(detail.isNotFound.value).toBe(true)
    expect(detail.isError.value).toBe(true)
  })

  it('skips API requests for invalid IDs and propagates API errors for valid IDs', async () => {
    let detailRequests = 0
    apiClient.defaults.adapter = async (config) => {
      detailRequests += 1
      throw new AxiosError('Not Found', AxiosError.ERR_BAD_REQUEST, config, undefined, {
        status: 404,
        statusText: 'Not Found',
        headers: new AxiosHeaders(),
        config,
        data: { detail: 'No LauncherConfig matches the given query.' },
      })
    }

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const routeId = ref<string>('invalid-id')
    const detail = ctx.run(() => useRocketDetail(routeId))
    await flushMicrotasks()

    expect(detailRequests).toBe(0)
    expect(detail.isInvalidId.value).toBe(true)
    expect(detail.isError.value).toBe(true)
    expect(isAppApiError(detail.error.value) && detail.error.value.code).toBe('INVALID_ID')

    routeId.value = '999999'
    await flushMicrotasks()

    expect(detailRequests).toBe(1)
    expect(detail.isNotFound.value).toBe(true)
    expect(detail.isError.value).toBe(true)
    expect(isAppApiError(detail.error.value) && detail.error.value.status).toBe(404)
  })

  it('aborts stale in-flight request on rapid ID change and never displays wrong rocket data', async () => {
    const abortedIds: string[] = []
    const requestedUrls: string[] = []
    let resolveSlowRequest: (() => void) | undefined

    apiClient.defaults.adapter = (config) =>
      new Promise((resolve, reject) => {
        requestedUrls.push(config.url ?? '')
        const url = config.url ?? ''

        if (url.includes('/133/')) {
          const onAbort = () => {
            abortedIds.push('133')
            reject(new AxiosError('canceled', AxiosError.ERR_CANCELED, config))
          }
          if (config.signal?.aborted) {
            onAbort()
            return
          }
          config.signal?.addEventListener?.('abort', onAbort)
          resolveSlowRequest = () => {
            resolve({
              status: 200,
              statusText: 'OK',
              headers: new AxiosHeaders(),
              config,
              data: makeRocket(133, 'Falcon 1'),
            })
          }
          return
        }

        resolve({
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: makeRocket(164, 'Falcon 9 Block 5'),
        })
      })

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const routeId = ref<string>('133')
    const detail = ctx.run(() => useRocketDetail(routeId))
    await flushMicrotasks(2)

    expect(detail.isLoading.value).toBe(true)

    routeId.value = '164'
    await flushMicrotasks()

    expect(abortedIds).toEqual(['133'])
    expect(detail.rocket.value?.id).toBe(164)
    expect(detail.rocket.value?.full_name).toBe('Falcon 9 Block 5')

    resolveSlowRequest?.()
    await flushMicrotasks()

    expect(detail.rocket.value?.id).toBe(164)

    routeId.value = '164'
    await flushMicrotasks()
    expect(requestedUrls.filter((u) => u.includes('/164/'))).toHaveLength(1)
  })

  it('loads paginated rocket pages incrementally via fetchNextPage and stops when next is null', async () => {
    const requestedOffsets: number[] = []
    apiClient.defaults.adapter = async (config) => {
      const offset = Number(config.params?.offset ?? 0)
      requestedOffsets.push(offset)

      if (offset === 0) {
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: {
            count: 3,
            next: 'https://lldev.thespacedevs.com/2.2.0/config/launcher/?limit=2&manufacturer__name=SpaceX&mode=detailed&offset=2',
            previous: null,
            results: [makeRocket(133, 'Falcon 1'), makeRocket(164, 'Falcon 9')],
          },
        }
      }

      return {
        status: 200,
        statusText: 'OK',
        headers: new AxiosHeaders(),
        config,
        data: {
          count: 3,
          next: null,
          previous:
            'https://lldev.thespacedevs.com/2.2.0/config/launcher/?limit=2&manufacturer__name=SpaceX&mode=detailed&offset=0',
          results: [makeRocket(161, 'Falcon Heavy')],
        },
      }
    }

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const rocketsQuery = ctx.run(() => useRockets())
    await flushMicrotasks()

    expect(requestedOffsets).toEqual([0])
    expect(rocketsQuery.rockets.value.map((r) => r.id)).toEqual([133, 164])
    expect(rocketsQuery.count.value).toBe(3)
    expect(rocketsQuery.hasNextPage.value).toBe(true)

    await rocketsQuery.fetchNextPage()
    await flushMicrotasks()

    expect(requestedOffsets).toEqual([0, 2])
    expect(rocketsQuery.rockets.value.map((r) => r.id)).toEqual([133, 164, 161])
    expect(rocketsQuery.hasNextPage.value).toBe(false)
  })

  it('preserves loaded rockets when fetchNextPage fails and exposes isFetchNextPageError', async () => {
    apiClient.defaults.adapter = async (config) => {
      const offset = Number(config.params?.offset ?? 0)
      if (offset === 0) {
        return {
          status: 200,
          statusText: 'OK',
          headers: new AxiosHeaders(),
          config,
          data: {
            count: 3,
            next: 'https://lldev.thespacedevs.com/2.2.0/config/launcher/?offset=2',
            previous: null,
            results: [makeRocket(133, 'Falcon 1'), makeRocket(164, 'Falcon 9')],
          },
        }
      }

      throw new AxiosError('Server down', 'ERR_BAD_RESPONSE', config, undefined, {
        status: 500,
        statusText: 'Internal Server Error',
        headers: new AxiosHeaders(),
        config,
        data: {},
      })
    }

    const ctx = createTestContext()
    cleanups.push(ctx.cleanup)

    const rocketsQuery = ctx.run(() => useRockets())
    await flushMicrotasks()

    expect(rocketsQuery.rockets.value).toHaveLength(2)
    expect(rocketsQuery.hasNextPage.value).toBe(true)

    await rocketsQuery.fetchNextPage()
    await flushMicrotasks()

    expect(rocketsQuery.rockets.value.map((r) => r.id)).toEqual([133, 164])
    expect(rocketsQuery.isFetchNextPageError.value).toBe(true)
    expect(rocketsQuery.isError.value).toBe(true)
  })
})

describe('Vue Router routes & navigation persistence', () => {
  it('navigates between /, /rockets/:id, back/forward, and unknown routes while preserving Pinia state', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: '/', component: StubComponent },
        {
          path: '/rockets/:id',
          name: '/rockets/[id]',
          component: StubComponent,
        },
      ],
    })

    const pinia = createPinia()
    const app = createApp(StubComponent)
    app.use(pinia)
    app.use(router)

    const store = useRocketStore(pinia)
    const local = store.addRocket({ full_name: 'Persisted Across Routes' })

    await router.push('/')
    await router.isReady()
    expect(router.currentRoute.value.path).toBe('/')
    expect(router.currentRoute.value.matched).toHaveLength(1)

    await router.push('/rockets/133')
    expect(router.currentRoute.value.path).toBe('/rockets/133')
    expect(router.currentRoute.value.params).toEqual({ id: '133' })

    await router.push(`/rockets/${local.id}`)
    expect(router.currentRoute.value.params).toEqual({ id: local.id })
    expect(store.getLocalRocketById(local.id)?.full_name).toBe('Persisted Across Routes')

    router.back()
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(router.currentRoute.value.path).toBe('/rockets/133')

    router.forward()
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(router.currentRoute.value.path).toBe(`/rockets/${local.id}`)

    await router.push('/non-existent-route')
    expect(router.currentRoute.value.matched).toHaveLength(0)
  })
})
