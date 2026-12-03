<template>
  <v-dialog
    :model-value="modelValue"
    max-width="560"
    scrollable
    @update:model-value="handleDialogToggle"
  >
    <v-card
      color="surface"
      border
      rounded="lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-rocket-dialog-title"
      data-testid="add-rocket-dialog"
    >
      <div class="d-flex align-start justify-space-between px-6 pt-5 pb-4">
        <div>
          <h2 id="add-rocket-dialog-title" class="text-h6 font-weight-bold text-primary">
            Add New Rocket
          </h2>
          <p class="text-body-2 text-secondary mt-1 mb-0">
            Add a rocket to your current collection.
          </p>
        </div>

        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          color="secondary"
          aria-label="Close dialog"
          data-testid="close-dialog-button"
          @click="closeDialog"
        />
      </div>

      <v-divider />

      <v-card-text class="px-6 py-5">
        <v-form novalidate @submit.prevent="handleSubmit">
          <div class="mb-4">
            <label
              for="rocket-name-input"
              class="d-block text-body-2 font-weight-medium text-primary mb-1"
            >
              Rocket Name <span class="text-error" aria-hidden="true">*</span>
            </label>
            <v-text-field
              id="rocket-name-input"
              ref="nameFieldRef"
              v-model="form.full_name"
              placeholder="Enter rocket name"
              variant="outlined"
              density="comfortable"
              rounded="lg"
              required
              aria-required="true"
              :error-messages="errors.full_name ? [errors.full_name] : []"
              hide-details="auto"
              data-testid="input-full-name"
              @blur="handleBlur('full_name')"
              @update:model-value="handleInput('full_name')"
            />
          </div>

          <div class="mb-4">
            <label
              for="rocket-description-input"
              class="d-block text-body-2 font-weight-medium text-primary mb-1"
            >
              Description <span class="text-error" aria-hidden="true">*</span>
            </label>
            <v-textarea
              id="rocket-description-input"
              ref="descriptionFieldRef"
              v-model="form.description"
              placeholder="Enter rocket description"
              variant="outlined"
              density="comfortable"
              rounded="lg"
              rows="3"
              auto-grow
              required
              aria-required="true"
              :error-messages="errors.description ? [errors.description] : []"
              hide-details="auto"
              data-testid="input-description"
              @blur="handleBlur('description')"
              @update:model-value="handleInput('description')"
            />
          </div>

          <div class="mb-4">
            <label
              for="rocket-image-url-input"
              class="d-block text-body-2 font-weight-medium text-primary mb-1"
            >
              Image URL
            </label>
            <v-text-field
              id="rocket-image-url-input"
              ref="imageUrlFieldRef"
              v-model="form.image_url"
              type="url"
              placeholder="https://example.com/rocket.jpg"
              hint="Optional. A placeholder will be used if unavailable."
              persistent-hint
              variant="outlined"
              density="comfortable"
              rounded="lg"
              :error-messages="errors.image_url ? [errors.image_url] : []"
              hide-details="auto"
              data-testid="input-image-url"
              @blur="handleBlur('image_url')"
              @update:model-value="handleInput('image_url')"
            />
          </div>

          <v-row dense class="mb-2">
            <v-col cols="12" sm="6">
              <label
                for="rocket-launch-cost-input"
                class="d-block text-body-2 font-weight-medium text-primary mb-1"
              >
                Launch Cost
              </label>
              <v-text-field
                id="rocket-launch-cost-input"
                ref="launchCostFieldRef"
                v-model="form.launch_cost"
                type="number"
                inputmode="decimal"
                min="0"
                placeholder="Enter amount"
                variant="outlined"
                density="comfortable"
                rounded="lg"
                :error-messages="errors.launch_cost ? [errors.launch_cost] : []"
                hide-details="auto"
                data-testid="input-launch-cost"
                @blur="handleBlur('launch_cost')"
                @update:model-value="handleInput('launch_cost')"
              />
            </v-col>

            <v-col cols="12" sm="6">
              <label
                for="rocket-country-input"
                class="d-block text-body-2 font-weight-medium text-primary mb-1"
              >
                Country Code
              </label>
              <v-text-field
                id="rocket-country-input"
                ref="countryFieldRef"
                v-model="form.country_code"
                placeholder="e.g. USA"
                variant="outlined"
                density="comfortable"
                rounded="lg"
                :error-messages="errors.country_code ? [errors.country_code] : []"
                hide-details="auto"
                data-testid="input-country-code"
                @blur="handleBlur('country_code')"
                @update:model-value="handleInput('country_code')"
              />
            </v-col>
          </v-row>

          <div>
            <label
              for="rocket-maiden-flight-input"
              class="d-block text-body-2 font-weight-medium text-primary mb-1"
            >
              Maiden Flight
            </label>
            <v-text-field
              id="rocket-maiden-flight-input"
              ref="maidenFlightFieldRef"
              v-model="form.maiden_flight"
              type="date"
              variant="outlined"
              density="comfortable"
              rounded="lg"
              :error-messages="errors.maiden_flight ? [errors.maiden_flight] : []"
              hide-details="auto"
              data-testid="input-maiden-flight"
              @blur="handleBlur('maiden_flight')"
              @update:model-value="handleInput('maiden_flight')"
            />
          </div>
        </v-form>
      </v-card-text>

      <v-divider />

      <v-card-actions class="px-6 py-4 justify-end ga-2">
        <v-btn
          variant="outlined"
          color="secondary"
          :disabled="isSubmitting"
          data-testid="cancel-rocket-button"
          @click="closeDialog"
        >
          Cancel
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          prepend-icon="mdi-plus"
          :loading="isSubmitting"
          :disabled="isSubmitting"
          data-testid="submit-rocket-button"
          @click="handleSubmit"
        >
          Add Rocket
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script lang="ts" setup>
import { nextTick, reactive, ref, watch, type ComponentPublicInstance } from 'vue'
import {
  createInitialRocketFormValues,
  type RocketFormErrors,
  type RocketFormField,
  type RocketFormValues,
  validateRocketField,
  validateRocketForm,
} from '../../schemas/rocket-form.schema'
import type { LocalRocketInput } from '../../types/rocket.types'

const props = defineProps<{
  modelValue: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [payload: LocalRocketInput]
}>()

const form = reactive<RocketFormValues>(createInitialRocketFormValues())
const errors = reactive<RocketFormErrors>({})
const touched = reactive<Partial<Record<RocketFormField, boolean>>>({})
const isSubmitting = ref(false)

const nameFieldRef = ref<ComponentPublicInstance | null>(null)
const descriptionFieldRef = ref<ComponentPublicInstance | null>(null)
const imageUrlFieldRef = ref<ComponentPublicInstance | null>(null)
const launchCostFieldRef = ref<ComponentPublicInstance | null>(null)
const countryFieldRef = ref<ComponentPublicInstance | null>(null)
const maidenFlightFieldRef = ref<ComponentPublicInstance | null>(null)

const fieldOrder: RocketFormField[] = [
  'full_name',
  'description',
  'image_url',
  'launch_cost',
  'country_code',
  'maiden_flight',
]

const fieldRefs: Record<RocketFormField, typeof nameFieldRef> = {
  full_name: nameFieldRef,
  description: descriptionFieldRef,
  image_url: imageUrlFieldRef,
  launch_cost: launchCostFieldRef,
  country_code: countryFieldRef,
  maiden_flight: maidenFlightFieldRef,
}

function resetForm() {
  Object.assign(form, createInitialRocketFormValues())
  for (const field of fieldOrder) {
    delete errors[field]
    delete touched[field]
  }
  isSubmitting.value = false
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (!isOpen) {
      resetForm()
    }
  },
)

function handleDialogToggle(value: boolean) {
  emit('update:modelValue', value)
}

function closeDialog() {
  emit('update:modelValue', false)
}

function handleBlur(field: RocketFormField) {
  touched[field] = true
  const message = validateRocketField(field, form[field])
  if (message) {
    errors[field] = message
  } else {
    delete errors[field]
  }
}

function handleInput(field: RocketFormField) {
  if (!touched[field] && !errors[field]) {
    return
  }
  const message = validateRocketField(field, form[field])
  if (message) {
    errors[field] = message
  } else {
    delete errors[field]
  }
}

async function focusFirstInvalidField() {
  await nextTick()
  for (const field of fieldOrder) {
    if (errors[field]) {
      const el = fieldRefs[field].value?.$el as HTMLElement | undefined
      const focusTarget = el?.querySelector<HTMLElement>('input, textarea')
      focusTarget?.focus()
      break
    }
  }
}

async function handleSubmit() {
  if (isSubmitting.value) {
    return
  }

  isSubmitting.value = true
  const result = validateRocketForm(form)

  if (!result.success) {
    for (const field of fieldOrder) {
      touched[field] = true
      if (result.errors[field]) {
        errors[field] = result.errors[field]
      } else {
        delete errors[field]
      }
    }
    isSubmitting.value = false
    await focusFirstInvalidField()
    return
  }

  emit('submit', result.data)
  closeDialog()
}
</script>
