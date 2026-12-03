import { normalizeApiRocketId } from './rocket-id'

export const rocketKeys = {
  all: ['rockets'] as const,
  list: () => [...rocketKeys.all, 'list'] as const,
  detail: (id: number | string) => {
    const normalizedId = normalizeApiRocketId(id)
    if (normalizedId === null) {
      throw new Error(`Invalid API rocket ID for query key: ${String(id)}`)
    }
    return [...rocketKeys.all, 'detail', normalizedId] as const
  },
}
