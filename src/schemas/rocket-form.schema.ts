import { z } from 'zod'
import type { LocalRocketInput } from '../types/rocket.types'

export interface RocketFormValues {
  full_name: string
  description: string
  image_url: string
  launch_cost: string
  country_code: string
  maiden_flight: string
}

export type RocketFormField = keyof RocketFormValues
export type RocketFormErrors = Partial<Record<RocketFormField, string>>

export function createInitialRocketFormValues(): RocketFormValues {
  return {
    full_name: '',
    description: '',
    image_url: '',
    launch_cost: '',
    country_code: '',
    maiden_flight: '',
  }
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day))
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  )
}

const fullNameFieldSchema = z
  .string()
  .transform((value) => value.trim())
  .pipe(
    z
      .string()
      .min(1, 'Rocket name is required.')
      .max(120, 'Rocket name must be 120 characters or fewer.'),
  )

const descriptionFieldSchema = z
  .string()
  .transform((value) => value.trim())
  .pipe(
    z
      .string()
      .min(1, 'Description is required.')
      .max(1000, 'Description must be 1000 characters or fewer.'),
  )

const imageUrlFieldSchema = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => value.length === 0 || isValidHttpUrl(value), {
    message: 'Please enter a valid image URL.',
  })
  .transform((value) => (value.length > 0 ? value : null))

const launchCostFieldSchema = z
  .string()
  .transform((value) => value.trim())
  .refine(
    (value) =>
      value.length === 0 ||
      (/^\d+(\.\d+)?$/.test(value) && Number.isFinite(Number(value)) && Number(value) >= 0),
    {
      message: 'Launch cost must be a valid non-negative number.',
    },
  )
  .transform((value) => (value.length > 0 ? value : null))

const countryCodeFieldSchema = z
  .string()
  .transform((value) => value.trim().toUpperCase())
  .refine((value) => value.length === 0 || /^[A-Z]{2,3}$/.test(value), {
    message: 'Country code must be 2 to 3 letters (e.g. USA).',
  })
  .transform((value) => (value.length > 0 ? value : null))

const maidenFlightFieldSchema = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => value.length === 0 || isValidIsoDate(value), {
    message: 'Please enter a valid date.',
  })
  .transform((value) => (value.length > 0 ? value : null))

export const rocketFormSchema = z.object({
  full_name: fullNameFieldSchema,
  description: descriptionFieldSchema,
  image_url: imageUrlFieldSchema,
  launch_cost: launchCostFieldSchema,
  country_code: countryCodeFieldSchema,
  maiden_flight: maidenFlightFieldSchema,
})

const fieldSchemas: Record<RocketFormField, z.ZodType<string | null, string>> = {
  full_name: fullNameFieldSchema,
  description: descriptionFieldSchema,
  image_url: imageUrlFieldSchema,
  launch_cost: launchCostFieldSchema,
  country_code: countryCodeFieldSchema,
  maiden_flight: maidenFlightFieldSchema,
}

export function validateRocketField(field: RocketFormField, value: string): string | undefined {
  const result = fieldSchemas[field].safeParse(value)
  if (result.success) {
    return undefined
  }
  return result.error.issues[0]?.message
}

export function validateRocketForm(
  values: RocketFormValues,
): { success: true; data: LocalRocketInput } | { success: false; errors: RocketFormErrors } {
  const result = rocketFormSchema.safeParse(values)

  if (result.success) {
    return {
      success: true,
      data: result.data,
    }
  }

  const errors: RocketFormErrors = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && key in values && !(key in errors)) {
      errors[key as RocketFormField] = issue.message
    }
  }

  return {
    success: false,
    errors,
  }
}
