import { z } from 'zod'

const DEFAULT_API_BASE_URL = 'https://lldev.thespacedevs.com/2.2.0'

const envSchema = z.object({
  VITE_API_BASE_URL: z.url().transform((value) => value.replace(/\/+$/, '')),
})

export const env = envSchema.parse({
  VITE_API_BASE_URL: import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL,
})
