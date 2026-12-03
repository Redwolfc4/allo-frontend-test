<template>
  <v-sheet
    role="alert"
    aria-live="assertive"
    border
    rounded="lg"
    color="surface"
    class="pa-6 pa-sm-8 text-center"
    data-testid="error-state"
  >
    <v-icon
      icon="mdi-alert-circle-outline"
      size="40"
      color="error"
      class="mb-3"
      aria-hidden="true"
    />
    <h2 class="text-h6 font-weight-semibold text-primary mb-2">{{ title }}</h2>
    <p class="text-body-2 text-secondary mx-auto mb-5" style="max-width: 440px">
      {{ message }}
    </p>
    <v-btn
      v-if="canRetry"
      color="primary"
      variant="flat"
      :loading="isRetrying"
      :disabled="isRetrying"
      prepend-icon="mdi-refresh"
      @click="$emit('retry')"
    >
      Retry
    </v-btn>
  </v-sheet>
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    title?: string
    message: string
    canRetry?: boolean
    isRetrying?: boolean
  }>(),
  {
    title: 'Unable to load rockets',
    canRetry: true,
    isRetrying: false,
  },
)

defineEmits<{
  retry: []
}>()
</script>
