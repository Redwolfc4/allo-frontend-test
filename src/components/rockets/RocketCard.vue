<template>
  <v-card
    :to="detailRoute"
    border
    color="surface"
    class="rocket-card d-flex flex-column h-100"
    data-testid="rocket-card"
  >
    <RocketImage :src="rocket.image_url" :alt="displayName" />

    <div class="pa-5 d-flex flex-column flex-grow-1">
      <h2 class="text-subtitle-1 font-weight-bold text-primary mb-2">
        {{ displayName }}
      </h2>

      <p class="text-body-2 text-secondary line-clamp-3 mb-4">
        {{ displayDescription }}
      </p>

      <div
        class="rocket-card__footer mt-auto pt-3 d-flex align-center justify-space-between text-body-2 font-weight-medium text-primary"
      >
        <span>View Details</span>
        <v-icon icon="mdi-arrow-top-right" size="18" aria-hidden="true" />
      </div>
    </div>
  </v-card>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { CombinedRocket } from '../../types/rocket.types'
import { getRocketDisplayDescription, getRocketDisplayName } from '../../utils/rocket-formatters'
import RocketImage from './RocketImage.vue'

const props = defineProps<{
  rocket: CombinedRocket
}>()

const displayName = computed(() => getRocketDisplayName(props.rocket))
const displayDescription = computed(() => getRocketDisplayDescription(props.rocket.description))
const detailRoute = computed(() => `/rockets/${props.rocket.id}`)
</script>

<style scoped>
.rocket-card {
  transition: border-color 150ms ease;
}

.rocket-card:hover {
  border-color: #9ca3af !important;
}

.rocket-card__footer {
  border-top: 1px solid #f3f4f6;
}
</style>
