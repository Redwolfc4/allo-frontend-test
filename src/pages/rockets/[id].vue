<template>
  <v-container class="py-8">
    <div class="mb-4">
      <router-link to="/">Back to Rocket List</router-link>
    </div>

    <p v-if="isLoading" data-testid="detail-loading">Loading rocket detail...</p>

    <div v-else-if="isError" data-testid="detail-error">
      <h1 class="text-h5 mb-2">
        {{ isInvalidId ? 'Invalid Rocket ID' : isNotFound ? 'Rocket Not Found' : 'Error' }}
      </h1>
      <p class="mb-4">{{ error?.message || 'Unable to load rocket details.' }}</p>
      <v-btn v-if="canRetry" variant="outlined" @click="refetch()">Retry</v-btn>
    </div>

    <div v-else-if="rocket" data-testid="detail-success">
      <h1 class="text-h5 mb-2">{{ rocket.full_name || rocket.name || `Rocket #${rocket.id}` }}</h1>
      <p class="mb-2">ID: {{ rocket.id }} ({{ rocket.source }})</p>
      <p class="mb-2">Description: {{ rocket.description ?? 'N/A' }}</p>
      <p class="mb-2">Launch cost: {{ rocket.launch_cost ?? 'N/A' }}</p>
      <p class="mb-2">Country: {{ rocket.manufacturer?.country_code ?? 'N/A' }}</p>
      <p class="mb-2">Maiden flight: {{ rocket.maiden_flight ?? 'N/A' }}</p>
      <p>Image URL: {{ rocket.image_url ?? 'N/A' }}</p>
    </div>
  </v-container>
</template>

<script lang="ts" setup>
import { computed, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useRocketDetail } from '../../composables/useRocketDetail'
import { isAppApiError } from '../../lib/axios'

const route = useRoute('/rockets/[id]')
const { rocket, isLoading, isError, isInvalidId, isNotFound, error, refetch } = useRocketDetail(
  () => route.params.id,
)

const canRetry = computed(() => {
  if (!error.value || isInvalidId.value || isNotFound.value) {
    return false
  }
  return isAppApiError(error.value) ? error.value.isRetryable : true
})

watch(
  [() => rocket.value?.full_name, isLoading, isError],
  ([fullName, loading, hasError]) => {
    if (fullName) {
      document.title = `${fullName} | SpaceX Rockets`
    } else if (loading) {
      document.title = 'Loading Rocket... | SpaceX Rockets'
    } else if (hasError) {
      document.title = 'Rocket Detail Error | SpaceX Rockets'
    }
  },
  { immediate: true },
)

onUnmounted(() => {
  document.title = 'SpaceX Rockets'
})
</script>
