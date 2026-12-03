import { afterEach, describe, expect, it } from 'bun:test'
import { createApp, effectScope, nextTick } from 'vue'
import { createPinia } from 'pinia'
import { AxiosHeaders } from 'axios'
import { useCombinedRockets } from '../src/composables/useCombinedRockets'
import { useRocketDetail } from '../src/composables/useRocketDetail'
import { useRocketFilter } from '../src/composables/useRocketFilter'
import { apiClient } from '../src/lib/axios'
import { createAppQueryClient, VueQueryPlugin } from '../src/plugins/vue-query'
import {
  createInitialRocketFormValues,
  validateRocketField,
  validateRocketForm,
} from '../src/schemas/rocket-form.schema'
import { useRocketStore } from '../src/stores/rocket.store'

const originalAdapter = apiClient.defaults.adapter
const StubComponent = { render: () => null }
const cleanups: Array<() => void> = []

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  while (cleanups.length > 0) {
    cleanups.pop()?.()
  }
})

describe('rocket-form.schema', () => {
  it('fails required validation for empty or whitespace-only name and description', () => {
    const emptyResult = validateRocketForm(createInitialRocketFormValues())
    expect(emptyResult.success).toBe(false)
    if (!emptyResult.success) {
      expect(emptyResult.errors.full_name).toBe('Rocket name is required.')
      expect(emptyResult.errors.description).toBe('Description is required.')
    }

    const whitespaceResult = validateRocketForm({
      full_name: '   \t ',
      description: '  \n ',
      image_url: '',
      launch_cost: '',
      country_code: '',
      maiden_flight: '',
    })
    expect(whitespaceResult.success).toBe(false)
    if (!whitespaceResult.success) {
      expect(whitespaceResult.errors.full_name).toBe('Rocket name is required.')
      expect(whitespaceResult.errors.description).toBe('Description is required.')
    }
  })

  it('normalizes empty optional fields to null when required fields are valid', () => {
    const result = validateRocketForm({
      full_name: '  Nusantara One  ',
      description: '  Lightweight orbital test vehicle.  ',
      image_url: '   ',
      launch_cost: ' ',
      country_code: '  ',
      maiden_flight: '',
    })

    expect(result).toEqual({
      success: true,
      data: {
        full_name: 'Nusantara One',
        description: 'Lightweight orbital test vehicle.',
        image_url: null,
        launch_cost: null,
        country_code: null,
        maiden_flight: null,
      },
    })
  })

  it('validates image URL protocol strictly (http/https only)', () => {
    expect(validateRocketField('image_url', 'https://example.com/rocket.jpg')).toBeUndefined()
    expect(validateRocketField('image_url', 'http://example.com/rocket.png')).toBeUndefined()
    expect(validateRocketField('image_url', 'not-a-url')).toBe('Please enter a valid image URL.')
    expect(validateRocketField('image_url', 'javascript:alert(1)')).toBe(
      'Please enter a valid image URL.',
    )
    expect(validateRocketField('image_url', 'file:///etc/passwd')).toBe(
      'Please enter a valid image URL.',
    )
  })

  it('validates launch cost including zero and rejects negative or non-numeric values', () => {
    expect(validateRocketField('launch_cost', '0')).toBeUndefined()
    expect(validateRocketField('launch_cost', '15000000')).toBeUndefined()
    expect(validateRocketField('launch_cost', '-100')).toBe(
      'Launch cost must be a valid non-negative number.',
    )
    expect(validateRocketField('launch_cost', 'Infinity')).toBe(
      'Launch cost must be a valid non-negative number.',
    )
    expect(validateRocketField('launch_cost', 'NaN')).toBe(
      'Launch cost must be a valid non-negative number.',
    )
    expect(validateRocketField('launch_cost', 'abc')).toBe(
      'Launch cost must be a valid non-negative number.',
    )

    const zeroResult = validateRocketForm({
      ...createInitialRocketFormValues(),
      full_name: 'Zero Cost Rocket',
      description: 'Test rocket',
      launch_cost: '0',
    })
    expect(zeroResult.success).toBe(true)
    if (zeroResult.success) {
      expect(zeroResult.data.launch_cost).toBe('0')
    }
  })

  it('validates ISO maiden_flight date and uppercases valid country_code', () => {
    expect(validateRocketField('maiden_flight', '2026-12-01')).toBeUndefined()
    expect(validateRocketField('maiden_flight', '2026-02-30')).toBe('Please enter a valid date.')
    expect(validateRocketField('maiden_flight', '2026-13-01')).toBe('Please enter a valid date.')
    expect(validateRocketField('maiden_flight', '01-12-2026')).toBe('Please enter a valid date.')

    const fullResult = validateRocketForm({
      full_name: 'Nusantara Explorer',
      description: 'A locally added demonstration rocket.',
      image_url: 'https://example.com/nusantara.jpg',
      launch_cost: '15000000',
      country_code: ' idn ',
      maiden_flight: '2026-12-01',
    })
    expect(fullResult).toEqual({
      success: true,
      data: {
        full_name: 'Nusantara Explorer',
        description: 'A locally added demonstration rocket.',
        image_url: 'https://example.com/nusantara.jpg',
        launch_cost: '15000000',
        country_code: 'IDN',
        maiden_flight: '2026-12-01',
      },
    })
  })
})

describe('Add Rocket Pinia, Filter & Detail integration', () => {
  it('adds validated rocket to Pinia, updates combined/filtered lists, and opens detail with zero extra API calls', async () => {
    let apiRequests = 0
    apiClient.defaults.adapter = async (config) => {
      apiRequests += 1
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
              id: 133,
              name: 'Falcon 1',
              full_name: 'Falcon 1',
              description: 'First orbital rocket.',
              image_url: null,
              launch_cost: '7000000',
              maiden_flight: '2006-03-24',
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
        const store = useRocketStore()
        const combined = useCombinedRockets()
        const filter = useRocketFilter(combined.rockets)
        return { store, combined, filter }
      }),
    )

    if (!state) {
      throw new Error('Failed to create test context')
    }

    for (let i = 0; i < 8; i += 1) {
      await Promise.resolve()
      await nextTick()
    }

    expect(apiRequests).toBe(1)

    const validation = validateRocketForm({
      full_name: 'Nusantara Explorer',
      description: 'A locally added demonstration rocket.',
      image_url: '',
      launch_cost: '15000000',
      country_code: 'idn',
      maiden_flight: '2026-12-01',
    })

    expect(validation.success).toBe(true)
    if (!validation.success) {
      return
    }

    const created = state.store.addRocket(validation.data)
    await nextTick()

    expect(apiRequests).toBe(1)
    expect(created.id).toMatch(/^local-/)
    expect(state.filter.totalCount.value).toBe(2)

    state.filter.searchQuery.value = 'Nusantara'
    await nextTick()
    expect(state.filter.filteredRockets.value.map((r) => r.id)).toEqual([created.id])
    expect(apiRequests).toBe(1)

    const detail = scope.run(() => app.runWithContext(() => useRocketDetail(created.id)))
    await nextTick()

    expect(apiRequests).toBe(1)
    expect(detail?.rocket.value?.full_name).toBe('Nusantara Explorer')
    expect(detail?.rocket.value?.launch_cost).toBe('15000000')
    expect(detail?.rocket.value?.manufacturer?.country_code).toBe('IDN')
    expect(detail?.rocket.value?.maiden_flight).toBe('2026-12-01')
    expect(detail?.rocket.value?.image_url).toBeNull()
  })
})
