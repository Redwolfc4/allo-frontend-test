/**
 * plugins/vue-query.ts
 *
 * Configures TanStack Query defaults for the application.
 */

import { QueryClient, VueQueryPlugin, type VueQueryPluginOptions } from '@tanstack/vue-query'

export const ROCKET_QUERY_STALE_TIME_MS = 5 * 60 * 1000
export const ROCKET_QUERY_GC_TIME_MS = 30 * 60 * 1000

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: ROCKET_QUERY_STALE_TIME_MS,
        gcTime: ROCKET_QUERY_GC_TIME_MS,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  })
}

export const queryClient = createAppQueryClient()

export const vueQueryOptions: VueQueryPluginOptions = {
  queryClient,
}

export { VueQueryPlugin }
