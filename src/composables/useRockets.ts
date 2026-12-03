import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { getRockets } from '../services/rocket.service'
import { rocketKeys } from '../utils/rocket-query-keys'

export function useRockets() {
  const query = useQuery({
    queryKey: rocketKeys.list(),
    queryFn: ({ signal }) => getRockets(signal),
  })

  const rockets = computed(() => query.data.value?.results ?? [])
  const count = computed(() => query.data.value?.count ?? 0)

  return {
    ...query,
    rockets,
    count,
  }
}
