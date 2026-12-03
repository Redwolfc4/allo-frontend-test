import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { AppApiError, isAppApiError } from '../lib/axios'
import { getRocketById } from '../services/rocket.service'
import { useRocketStore } from '../stores/rocket.store'
import type { CombinedRocket, LocalRocket, RocketSource } from '../types/rocket.types'
import { parseRocketRouteId } from '../utils/rocket-id'
import { rocketKeys } from '../utils/rocket-query-keys'

const INACTIVE_DETAIL_KEY = [...rocketKeys.all, 'detail', 'inactive'] as const

export function useRocketDetail(id: MaybeRefOrGetter<string | string[] | number | undefined>) {
  const rocketStore = useRocketStore()

  const parsedId = computed(() => parseRocketRouteId(toValue(id)))
  const isApiId = computed(() => parsedId.value.kind === 'api')
  const isLocalId = computed(() => parsedId.value.kind === 'local')
  const isInvalidId = computed(() => parsedId.value.kind === 'invalid')

  const apiRocketId = computed(() => (parsedId.value.kind === 'api' ? parsedId.value.id : null))

  const localRocket = computed<LocalRocket | undefined>(() =>
    parsedId.value.kind === 'local' ? rocketStore.getLocalRocketById(parsedId.value.id) : undefined,
  )

  const query = useQuery({
    queryKey: computed(() =>
      apiRocketId.value !== null ? rocketKeys.detail(apiRocketId.value) : INACTIVE_DETAIL_KEY,
    ),
    queryFn: ({ signal }) => {
      if (apiRocketId.value === null) {
        return Promise.reject(
          new AppApiError({
            code: 'INVALID_ID',
            message: 'Rocket ID must be a positive integer.',
            isRetryable: false,
          }),
        )
      }
      return getRocketById(apiRocketId.value, signal)
    },
    enabled: isApiId,
  })

  const rocket = computed<CombinedRocket | null>(() => {
    if (parsedId.value.kind === 'local') {
      return localRocket.value ?? null
    }
    if (parsedId.value.kind === 'api' && query.data.value) {
      return {
        ...query.data.value,
        source: 'api',
      }
    }
    return null
  })

  const source = computed<RocketSource | null>(() => {
    if (parsedId.value.kind === 'local') {
      return 'local'
    }
    if (parsedId.value.kind === 'api') {
      return 'api'
    }
    return null
  })

  const isLoading = computed(() => isApiId.value && query.isLoading.value)
  const isFetching = computed(() => isApiId.value && query.isFetching.value)

  const isNotFound = computed(
    () =>
      (isLocalId.value && !localRocket.value) ||
      (isApiId.value && isAppApiError(query.error.value) && query.error.value.code === 'NOT_FOUND'),
  )

  const isError = computed(
    () =>
      isInvalidId.value ||
      (isLocalId.value && !localRocket.value) ||
      (isApiId.value && query.isError.value),
  )

  const error = computed<Error | null>(() => {
    if (isInvalidId.value) {
      return new AppApiError({
        code: 'INVALID_ID',
        message: 'Invalid rocket ID.',
        isRetryable: false,
      })
    }
    if (isLocalId.value && !localRocket.value) {
      return new AppApiError({
        code: 'NOT_FOUND',
        status: 404,
        message: 'Local rocket was not found.',
        isRetryable: false,
      })
    }
    if (isApiId.value) {
      return query.error.value
    }
    return null
  })

  const isSuccess = computed(
    () =>
      (isLocalId.value && Boolean(localRocket.value)) || (isApiId.value && query.isSuccess.value),
  )

  async function refetch() {
    if (!isApiId.value) {
      return undefined
    }
    return query.refetch()
  }

  return {
    parsedId,
    source,
    rocket,
    isApiId,
    isLocalId,
    isInvalidId,
    isNotFound,
    isLoading,
    isFetching,
    isError,
    error,
    isSuccess,
    refetch,
  }
}
