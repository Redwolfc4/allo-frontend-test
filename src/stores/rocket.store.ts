import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { LocalRocket, LocalRocketId, LocalRocketInput } from '../types/rocket.types'

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export const useRocketStore = defineStore('rockets', () => {
  const localRockets = ref<LocalRocket[]>([])

  function addRocket(input: LocalRocketInput): LocalRocket {
    const name = input.full_name.trim()
    const countryCode = normalizeOptionalText(input.country_code)

    const newRocket: LocalRocket = {
      id: `local-${crypto.randomUUID()}` as LocalRocketId,
      source: 'local',
      name,
      full_name: name,
      description: normalizeOptionalText(input.description),
      image_url: normalizeOptionalText(input.image_url),
      launch_cost: normalizeOptionalText(input.launch_cost),
      maiden_flight: normalizeOptionalText(input.maiden_flight),
      manufacturer: countryCode
        ? {
            id: 0,
            name: null,
            country_code: countryCode,
          }
        : null,
    }

    localRockets.value.unshift(newRocket)
    return newRocket
  }

  function getLocalRocketById(id: string): LocalRocket | undefined {
    const normalizedId = id.trim()
    return localRockets.value.find((rocket) => rocket.id === normalizedId)
  }

  return {
    localRockets,
    addRocket,
    getLocalRocketById,
  }
})
