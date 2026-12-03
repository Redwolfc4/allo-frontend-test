import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRocketStore } from '../stores/rocket.store'
import type { ApiRocketItem, CombinedRocket } from '../types/rocket.types'
import { useRockets } from './useRockets'

export function useCombinedRockets() {
  const rocketStore = useRocketStore()
  const { localRockets } = storeToRefs(rocketStore)
  const rocketsQuery = useRockets()

  const apiRockets = computed<ApiRocketItem[]>(() =>
    rocketsQuery.rockets.value.map((rocket) => ({
      ...rocket,
      source: 'api',
    })),
  )

  const rockets = computed<CombinedRocket[]>(() => [...localRockets.value, ...apiRockets.value])

  return {
    ...rocketsQuery,
    rockets,
    apiRockets,
    localRockets,
  }
}
