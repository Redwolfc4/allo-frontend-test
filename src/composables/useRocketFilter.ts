import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue'
import type { CombinedRocket } from '../types/rocket.types'

function matchesKeyword(value: string | null | undefined, normalizedQuery: string): boolean {
  if (typeof value !== 'string') {
    return false
  }
  return value.toLowerCase().includes(normalizedQuery)
}

export function useRocketFilter(rockets: MaybeRefOrGetter<CombinedRocket[]>) {
  const searchQuery = ref('')

  const normalizedQuery = computed(() => searchQuery.value.trim().toLowerCase())
  const isFiltering = computed(() => normalizedQuery.value.length > 0)

  const filteredRockets = computed<CombinedRocket[]>(() => {
    const source = toValue(rockets)
    const query = normalizedQuery.value

    if (!query) {
      return source
    }

    return source.filter(
      (rocket) =>
        matchesKeyword(rocket.full_name, query) ||
        matchesKeyword(rocket.name, query) ||
        matchesKeyword(rocket.description, query),
    )
  })

  const totalCount = computed(() => toValue(rockets).length)
  const filteredCount = computed(() => filteredRockets.value.length)

  function resetSearch() {
    searchQuery.value = ''
  }

  return {
    searchQuery,
    normalizedQuery,
    isFiltering,
    filteredRockets,
    totalCount,
    filteredCount,
    resetSearch,
  }
}
