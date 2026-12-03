import { afterEach, describe, expect, it } from 'bun:test'
import { createApp, effectScope, nextTick, ref } from 'vue'
import { createPinia } from 'pinia'
import { AxiosHeaders } from 'axios'
import { useCombinedRockets } from '../src/composables/useCombinedRockets'
import { useRocketFilter } from '../src/composables/useRocketFilter'
import { apiClient } from '../src/lib/axios'
import { createAppQueryClient, VueQueryPlugin } from '../src/plugins/vue-query'
import { useRocketStore } from '../src/stores/rocket.store'
import type { CombinedRocket } from '../src/types/rocket.types'
import { formatFilteredRocketCountLabel } from '../src/utils/rocket-formatters'

const originalAdapter = apiClient.defaults.adapter
const StubComponent = { render: () => null }

const fixtureRockets: CombinedRocket[] = [
  {
    id: 133,
    source: 'api',
    name: 'Falcon 1',
    full_name: 'Falcon 1',
    description: 'First privately developed liquid-fueled orbital launch vehicle.',
    image_url: null,
    launch_cost: '7000000',
    maiden_flight: '2006-03-24',
    manufacturer: { id: 121, name: 'SpaceX', country_code: 'USA' },
  },
  {
    id: 164,
    source: 'api',
    name: 'Falcon 9',
    full_name: 'Falcon 9 Block 5',
    description: 'Reusable two-stage orbital rocket.',
    image_url: null,
    launch_cost: '52000000',
    maiden_flight: '2018-05-11',
    manufacturer: { id: 121, name: 'SpaceX', country_code: 'USA' },
  },
  {
    id: 522,
    source: 'api',
    name: 'Starship',
    full_name: 'Starship V3',
    description: 'Super heavy-lift reusable launch system.',
    image_url: null,
    launch_cost: null,
    maiden_flight: '2026-05-22',
    manufacturer: { id: 121, name: 'SpaceX', country_code: 'USA' },
  },
  {
    id: 'local-1111',
    source: 'local',
    name: null,
    full_name: null,
    description: 'Custom Nusantara orbital testbed.',
    image_url: null,
    launch_cost: null,
    maiden_flight: null,
    manufacturer: null,
  },
]

const cleanups: Array<() => void> = []

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  while (cleanups.length > 0) {
    cleanups.pop()?.()
  }
})

describe('useRocketFilter', () => {
  it('returns all rockets when search query is empty or whitespace-only', () => {
    const rockets = ref<CombinedRocket[]>(fixtureRockets)
    const { searchQuery, isFiltering, filteredRockets, totalCount, filteredCount } =
      useRocketFilter(rockets)

    expect(isFiltering.value).toBe(false)
    expect(totalCount.value).toBe(4)
    expect(filteredCount.value).toBe(4)
    expect(filteredRockets.value).toEqual(fixtureRockets)

    searchQuery.value = '    '
    expect(isFiltering.value).toBe(false)
    expect(filteredRockets.value).toEqual(fixtureRockets)
  })

  it('filters case-insensitively with partial matching and whitespace normalization', () => {
    const rockets = ref<CombinedRocket[]>(fixtureRockets)
    const { searchQuery, isFiltering, filteredRockets, filteredCount } = useRocketFilter(rockets)

    searchQuery.value = 'Falcon'
    const exactCase = filteredRockets.value.map((r) => r.id)
    expect(exactCase).toEqual([133, 164])
    expect(isFiltering.value).toBe(true)
    expect(filteredCount.value).toBe(2)

    searchQuery.value = 'falcon'
    expect(filteredRockets.value.map((r) => r.id)).toEqual(exactCase)

    searchQuery.value = 'FALCON'
    expect(filteredRockets.value.map((r) => r.id)).toEqual(exactCase)

    searchQuery.value = '  Falcon 1  '
    expect(filteredRockets.value.map((r) => r.id)).toEqual([133])

    searchQuery.value = 'Starship'
    expect(filteredRockets.value.map((r) => r.id)).toEqual([522])
  })

  it('matches against description and handles null full_name / name safely', () => {
    const rockets = ref<CombinedRocket[]>(fixtureRockets)
    const { searchQuery, filteredRockets } = useRocketFilter(rockets)

    searchQuery.value = 'Nusantara'
    expect(filteredRockets.value.map((r) => r.id)).toEqual(['local-1111'])

    searchQuery.value = 'reusable'
    expect(filteredRockets.value.map((r) => r.id)).toEqual([164, 522])

    searchQuery.value = 'unknown-rocket-xyz'
    expect(filteredRockets.value).toEqual([])
  })

  it('resets search and does not mutate source array', () => {
    const original = [...fixtureRockets]
    const rockets = ref<CombinedRocket[]>(original)
    const { searchQuery, isFiltering, filteredRockets, resetSearch } = useRocketFilter(rockets)

    searchQuery.value = 'Starship'
    expect(filteredRockets.value).toHaveLength(1)

    resetSearch()
    expect(searchQuery.value).toBe('')
    expect(isFiltering.value).toBe(false)
    expect(filteredRockets.value).toEqual(fixtureRockets)
    expect(original).toEqual(fixtureRockets)
  })

  it('formats filtered rocket count labels cleanly', () => {
    expect(formatFilteredRocketCountLabel(4, 13)).toBe('Showing 4 of 13 rockets')
    expect(formatFilteredRocketCountLabel(0, 1)).toBe('Showing 0 of 1 rocket')
  })
})

describe('useCombinedRockets + useRocketFilter integration', () => {
  it('filters combined API + local rockets reactively with zero extra API requests', async () => {
    let listRequests = 0
    apiClient.defaults.adapter = async (config) => {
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
          results: [
            {
              id: 133,
              name: 'Falcon 1',
              full_name: 'Falcon 1',
              description: 'First orbital rocket.',
              image_url: null,
              launch_cost: '7000000',
              maiden_flight: '2006-03-24',
              manufacturer: { id: 121, name: 'SpaceX', country_code: 'USA' },
            },
            {
              id: 522,
              name: 'Starship',
              full_name: 'Starship V3',
              description: 'Heavy-lift launch vehicle.',
              image_url: null,
              launch_cost: null,
              maiden_flight: '2026-05-22',
              manufacturer: { id: 121, name: 'SpaceX', country_code: 'USA' },
            },
          ],
        },
      }
    }

    const queryClient = createAppQueryClient()
    const pinia = createPinia()
    const app = createApp(StubComponent)
    app.use(pinia)
    app.use(VueQueryPlugin, { queryClient })

    const scope = effectScope()
    cleanups.push(() => {
      scope.stop()
      queryClient.clear()
    })

    const state = scope.run(() =>
      app.runWithContext(() => {
        const combined = useCombinedRockets()
        const filter = useRocketFilter(combined.rockets)
        const store = useRocketStore()
        return { combined, filter, store }
      }),
    )

    if (!state) {
      throw new Error('Failed to initialize test scope')
    }

    for (let i = 0; i < 8; i += 1) {
      await Promise.resolve()
      await nextTick()
    }

    expect(listRequests).toBe(1)
    expect(state.filter.totalCount.value).toBe(2)

    state.filter.searchQuery.value = 'falcon'
    await nextTick()
    expect(state.filter.filteredRockets.value.map((r) => r.id)).toEqual([133])
    expect(listRequests).toBe(1)

    const local = state.store.addRocket({
      full_name: 'Falcon Local Prototype',
      description: 'Local test rocket',
    })
    await nextTick()

    expect(state.filter.totalCount.value).toBe(3)
    expect(state.filter.filteredRockets.value.map((r) => r.id)).toEqual([local.id, 133])
    expect(listRequests).toBe(1)

    state.filter.resetSearch()
    await nextTick()
    expect(state.filter.filteredCount.value).toBe(3)
    expect(listRequests).toBe(1)
  })
})
