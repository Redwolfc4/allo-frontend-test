import { computed } from 'vue'
import { useInfiniteQuery } from '@tanstack/vue-query'
import { DEFAULT_ROCKET_PAGE_LIMIT, getRockets, parseNextOffset } from '../services/rocket.service'
import type { Rocket } from '../types/rocket.types'
import { rocketKeys } from '../utils/rocket-query-keys'

export function useRockets() {
  const query = useInfiniteQuery({
    queryKey: rocketKeys.list(),
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      getRockets({
        limit: DEFAULT_ROCKET_PAGE_LIMIT,
        offset: pageParam,
        signal,
      }),
    getNextPageParam: (lastPage, allPages) => {
      const nextOffset = parseNextOffset(lastPage.next)
      if (nextOffset !== undefined) {
        return nextOffset
      }

      if (lastPage.next) {
        const loadedCount = allPages.reduce((sum, page) => sum + page.results.length, 0)
        if (loadedCount < lastPage.count) {
          return loadedCount
        }
      }

      return undefined
    },
  })

  const rockets = computed<Rocket[]>(() => {
    const pages = query.data.value?.pages
    if (!pages) {
      return []
    }

    const seenIds = new Set<number>()
    const merged: Rocket[] = []

    for (const page of pages) {
      for (const rocket of page.results) {
        if (!seenIds.has(rocket.id)) {
          seenIds.add(rocket.id)
          merged.push(rocket)
        }
      }
    }

    return merged
  })

  const count = computed(() => query.data.value?.pages[0]?.count ?? 0)

  return {
    ...query,
    rockets,
    count,
  }
}
