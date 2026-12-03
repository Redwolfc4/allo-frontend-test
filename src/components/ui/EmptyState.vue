<template>
  <v-sheet border rounded="lg" color="surface" class="pa-8 text-center" data-testid="empty-state">
    <v-icon icon="mdi-rocket-outline" size="40" color="secondary" class="mb-3" aria-hidden="true" />
    <h2 class="text-h6 font-weight-semibold text-primary mb-2">{{ title }}</h2>
    <p class="text-body-2 text-secondary mx-auto mb-0" style="max-width: 420px">
      {{ description }}
    </p>
    <v-btn
      v-if="actionLabel"
      color="primary"
      variant="outlined"
      class="mt-5"
      data-testid="empty-state-action"
      @click="$emit('action')"
    >
      {{ actionLabel }}
    </v-btn>
  </v-sheet>
</template>

<script lang="ts" setup>
withDefaults(
  defineProps<{
    title?: string
    description?: string
    actionLabel?: string
  }>(),
  {
    title: 'No rockets available.',
    description: 'There are currently no launch vehicles available to display.',
    actionLabel: undefined,
  },
)

defineEmits<{
  action: []
}>()
</script>
