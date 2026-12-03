import { afterEach, beforeEach, describe, expect, it } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'
import { AxiosHeaders, type AxiosAdapter } from 'axios'
import { apiClient } from '../src/lib/axios'
import { useRocketStore } from '../src/stores/rocket.store'

const originalAdapter = apiClient.defaults.adapter

beforeEach(() => {
  setActivePinia(createPinia())
})

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
})

describe('useRocketStore', () => {
  it('adds local rockets with collision-safe local-<uuid> IDs and no API calls', () => {
    let adapterCalled = false
    const mockAdapter: AxiosAdapter = async (config) => {
      adapterCalled = true
      return { status: 200, statusText: 'OK', headers: new AxiosHeaders(), config, data: {} }
    }
    apiClient.defaults.adapter = mockAdapter

    const store = useRocketStore()
    const created = store.addRocket({
      full_name: '  Allo Custom Rocket  ',
      description: '  Experimental launcher  ',
      image_url: '',
      launch_cost: null,
      maiden_flight: '2026-12-01',
      country_code: ' IDN ',
    })

    expect(adapterCalled).toBe(false)
    expect(created.id).toMatch(/^local-[0-9a-f-]+$/i)
    expect(created.source).toBe('local')
    expect(created.full_name).toBe('Allo Custom Rocket')
    expect(created.description).toBe('Experimental launcher')
    expect(created.image_url).toBeNull()
    expect(created.launch_cost).toBeNull()
    expect(created.maiden_flight).toBe('2026-12-01')
    expect(created.manufacturer).toEqual({
      id: 0,
      name: null,
      country_code: 'IDN',
    })
    expect(store.localRockets).toHaveLength(1)
  })

  it('keeps nullable manufacturer null when country_code is blank or missing', () => {
    const store = useRocketStore()
    const created = store.addRocket({
      full_name: 'Minimal Rocket',
      country_code: '   ',
    })

    expect(created.manufacturer).toBeNull()
    expect(created.description).toBeNull()
    expect(created.image_url).toBeNull()
    expect(created.launch_cost).toBeNull()
    expect(created.maiden_flight).toBeNull()
  })

  it('finds local rockets by ID and returns undefined for unknown IDs', () => {
    const store = useRocketStore()
    const created = store.addRocket({ full_name: 'Finder Rocket' })

    expect(store.getLocalRocketById(created.id)).toEqual(created)
    expect(store.getLocalRocketById(`  ${created.id}  `)).toEqual(created)
    expect(store.getLocalRocketById('local-does-not-exist')).toBeUndefined()
  })
})
