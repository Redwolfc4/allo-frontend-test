<template>
  <v-container class="py-6 py-md-10 rocket-detail-page">
    <nav aria-label="Breadcrumb" class="mb-6">
      <router-link
        to="/"
        class="back-link d-inline-flex align-center ga-2 text-body-2 font-weight-medium text-secondary text-decoration-none rounded-md pa-1 ml-n1"
        data-testid="back-to-rockets-link"
      >
        <v-icon icon="mdi-arrow-left" size="18" aria-hidden="true" />
        <span>Back to Rockets</span>
      </router-link>
    </nav>

    <RocketDetailSkeleton v-if="isLoading" />

    <div v-else-if="isError" data-testid="detail-error">
      <ErrorState
        :title="errorTitle"
        :message="errorMessage"
        :can-retry="canRetry"
        :is-retrying="isFetching"
        @retry="refetch()"
      />
    </div>

    <RocketDetail v-else-if="rocket" :rocket="rocket" />
  </v-container>
</template>

<script lang="ts" setup>
import { computed, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import RocketDetail from '../../components/rockets/RocketDetail.vue'
import RocketDetailSkeleton from '../../components/rockets/RocketDetailSkeleton.vue'
import ErrorState from '../../components/ui/ErrorState.vue'
import { useRocketDetail } from '../../composables/useRocketDetail'
import { isAppApiError } from '../../lib/axios'
import { getRocketDisplayName } from '../../utils/rocket-formatters'

const route = useRoute('/rockets/[id]')
const { rocket, isLoading, isFetching, isError, isInvalidId, isNotFound, error, refetch } =
  useRocketDetail(() => route.params.id)

const canRetry = computed(() => {
  if (!error.value || isInvalidId.value || isNotFound.value) {
    return false
  }
  return isAppApiError(error.value) ? error.value.isRetryable : true
})

const errorTitle = computed(() => {
  if (isInvalidId.value) {
    return 'Invalid Rocket ID'
  }
  if (isNotFound.value) {
    return 'Rocket Not Found'
  }
  return 'Unable to load rocket details'
})

const errorMessage = computed(() => {
  if (isInvalidId.value) {
    return 'The provided rocket ID is not valid. Please return to the rocket list.'
  }
  if (isNotFound.value) {
    return 'We could not find the requested rocket. It may have been removed or does not exist.'
  }
  return error.value?.message || 'Unable to load rocket details.'
})

watch(
  [rocket, isLoading, isError],
  ([currentRocket, loading, hasError]) => {
    if (currentRocket) {
      document.title = `${getRocketDisplayName(currentRocket)} | SpaceX Rockets`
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

<style scoped>
.rocket-detail-page {
  max-width: 1120px;
}

.back-link {
  transition: color 0.15s ease;
}

.back-link:hover {
  color: rgb(var(--v-theme-primary)) !important;
}

.back-link:focus-visible {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
</style>
