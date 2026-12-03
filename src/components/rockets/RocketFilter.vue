<template>
  <v-text-field
    :model-value="modelValue"
    :disabled="disabled"
    placeholder="Search rockets..."
    aria-label="Search rockets"
    prepend-inner-icon="mdi-magnify"
    clearable
    clear-icon="mdi-close-circle-outline"
    variant="outlined"
    density="comfortable"
    bg-color="surface"
    rounded="lg"
    hide-details
    single-line
    class="rocket-filter"
    data-testid="rocket-search-input"
    @update:model-value="handleUpdate"
    @click:clear="handleClear"
    @keydown.esc="handleClear"
  />
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    modelValue: string
    disabled?: boolean
  }>(),
  {
    disabled: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  clear: []
}>()

function handleUpdate(value: string | null) {
  emit('update:modelValue', value ?? '')
}

function handleClear() {
  emit('update:modelValue', '')
  emit('clear')
}
</script>

<style scoped>
.rocket-filter {
  width: 100%;
}

@media (min-width: 600px) {
  .rocket-filter {
    max-width: 360px;
  }
}
</style>
