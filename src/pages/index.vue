<template>
  <v-container class="app-container py-8 py-sm-10 px-4 px-sm-6">
    <header class="mb-6">
      <p class="text-overline text-secondary mb-1">LAUNCH VEHICLES</p>
      <h1 class="text-h4 font-weight-bold text-primary mb-2">Explore SpaceX Rockets</h1>
      <p class="text-body-1 text-secondary mb-0">
        Discover the launch vehicles developed by SpaceX.
      </p>
    </header>

    <div
      class="d-flex flex-column flex-sm-row align-stretch align-sm-center justify-space-between ga-3 pb-4 mb-6 border-b"
      data-testid="catalog-toolbar"
    >
      <RocketFilter v-model="searchQuery" :disabled="isLoading" @clear="resetSearch" />

      <div class="d-flex align-center justify-space-between justify-sm-end ga-3">
        <span class="text-body-2 font-weight-medium text-primary" data-testid="rocket-count">
          <AppSkeleton v-if="isLoading" type="text" width="96" height="18" />
          <template v-else>{{ countLabel }}</template>
        </span>

        <v-btn
          ref="addRocketBtnRef"
          color="primary"
          variant="flat"
          prepend-icon="mdi-plus"
          data-testid="add-rocket-button"
          @click="isAddDialogOpen = true"
        >
          Add Rocket
        </v-btn>
      </div>
    </div>

    <v-progress-linear
      v-if="isFetching && !isLoading"
      indeterminate
      color="primary"
      height="2"
      class="mb-4"
      aria-label="Refreshing rockets"
    />

    <LoadingState v-if="isLoading" />

    <ErrorState
      v-else-if="isError && rockets.length === 0"
      :message="errorMessage"
      :can-retry="canRetry"
      :is-retrying="isFetching"
      @retry="refetch()"
    />

    <EmptyState
      v-else-if="rockets.length === 0"
      title="No rockets available."
      description="There are currently no launch vehicles available to display."
    />

    <template v-else>
      <v-alert
        v-if="isError && !isFetchNextPageError"
        type="error"
        variant="tonal"
        class="mb-6"
        role="alert"
        data-testid="partial-error-banner"
      >
        <div class="d-flex flex-wrap align-center justify-space-between ga-3">
          <span>{{ errorMessage }}</span>
          <v-btn
            v-if="canRetry"
            size="small"
            variant="outlined"
            color="error"
            :loading="isFetching"
            :disabled="isFetching"
            @click="refetch()"
          >
            Retry
          </v-btn>
        </div>
      </v-alert>

      <EmptyState
        v-if="filteredRockets.length === 0"
        title="No rockets found."
        description="Try a different search keyword."
        action-label="Clear search"
        @action="resetSearch"
      />

      <RocketList v-else :rockets="filteredRockets" />

      <div
        v-if="filteredRockets.length > 0"
        ref="loadMoreTriggerRef"
        class="d-flex flex-column align-center justify-center py-6"
        data-testid="infinite-scroll-status"
      >
        <div
          v-if="isFetchingNextPage"
          class="d-flex align-center ga-3 text-body-2 text-secondary"
          role="status"
          aria-live="polite"
          data-testid="load-more-spinner"
        >
          <v-progress-circular indeterminate size="22" width="2" color="primary" />
          <span>Loading more rockets...</span>
        </div>

        <v-alert
          v-else-if="isFetchNextPageError"
          type="error"
          variant="tonal"
          density="compact"
          class="w-100"
          role="alert"
          data-testid="load-more-error"
        >
          <div class="d-flex flex-wrap align-center justify-space-between ga-3">
            <span>{{ errorMessage }}</span>
            <v-btn size="small" variant="outlined" color="error" @click="loadMoreRockets()">
              Retry
            </v-btn>
          </div>
        </v-alert>

        <span
          v-else-if="!hasNextPage"
          class="text-caption text-secondary"
          data-testid="load-more-end"
        >
          All rockets loaded
        </span>
      </div>
    </template>

    <AddRocketDialog v-model="isAddDialogOpen" @submit="handleAddRocket" />

    <v-snackbar
      v-model="snackbar.show"
      :timeout="3500"
      location="bottom right"
      color="primary"
      min-width="0"
      max-width="calc(100vw - 24px)"
      role="status"
      aria-live="polite"
      data-testid="add-rocket-snackbar"
    >
      {{ snackbar.message }}
    </v-snackbar>
  </v-container>
</template>

<script lang="ts" setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import AddRocketDialog from '../components/rockets/AddRocketDialog.vue'
import RocketFilter from '../components/rockets/RocketFilter.vue'
import RocketList from '../components/rockets/RocketList.vue'
import AppSkeleton from '../components/ui/AppSkeleton.vue'
import EmptyState from '../components/ui/EmptyState.vue'
import ErrorState from '../components/ui/ErrorState.vue'
import LoadingState from '../components/ui/LoadingState.vue'
import { useCombinedRockets } from '../composables/useCombinedRockets'
import { useRocketFilter } from '../composables/useRocketFilter'
import { isAppApiError } from '../lib/axios'
import { useRocketStore } from '../stores/rocket.store'
import type { LocalRocketInput } from '../types/rocket.types'
import { formatFilteredRocketCountLabel, formatRocketCountLabel } from '../utils/rocket-formatters'

const rocketStore = useRocketStore()
const {
  rockets,
  isLoading,
  isFetching,
  isError,
  error,
  refetch,
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  fetchNextPage,
} = useCombinedRockets()
const { searchQuery, isFiltering, filteredRockets, totalCount, filteredCount, resetSearch } =
  useRocketFilter(rockets)

const loadMoreTriggerRef = ref<HTMLElement | null>(null)
let loadMoreObserver: IntersectionObserver | null = null

function loadMoreRockets() {
  if (!hasNextPage.value || isFetchingNextPage.value || isLoading.value) {
    return
  }
  void fetchNextPage()
}

function disconnectLoadMoreObserver() {
  if (loadMoreObserver) {
    loadMoreObserver.disconnect()
    loadMoreObserver = null
  }
}

watch(
  loadMoreTriggerRef,
  (el) => {
    disconnectLoadMoreObserver()

    if (!el || typeof IntersectionObserver === 'undefined') {
      return
    }

    loadMoreObserver = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !isFetchNextPageError.value) {
          loadMoreRockets()
        }
      },
      {
        rootMargin: '80px',
        threshold: 0,
      },
    )

    loadMoreObserver.observe(el)
  },
  { flush: 'post' },
)

watch(isFetchingNextPage, async (isFetchingNow, wasFetching) => {
  if (wasFetching && !isFetchingNow && hasNextPage.value && !isFetchNextPageError.value) {
    await nextTick()
    const el = loadMoreTriggerRef.value
    if (el && el.getBoundingClientRect().top <= window.innerHeight + 80) {
      loadMoreRockets()
    }
  }
})

onBeforeUnmount(() => {
  disconnectLoadMoreObserver()
})

const isAddDialogOpen = ref(false)
const addRocketBtnRef = ref<ComponentPublicInstance | null>(null)
const snackbar = reactive({
  show: false,
  message: '',
})

watch(isAddDialogOpen, async (isOpen, wasOpen) => {
  if (!isOpen && wasOpen) {
    await nextTick()
    const el = addRocketBtnRef.value?.$el as HTMLElement | undefined
    el?.focus()
  }
})

const countLabel = computed(() =>
  isFiltering.value
    ? formatFilteredRocketCountLabel(filteredCount.value, totalCount.value)
    : formatRocketCountLabel(totalCount.value),
)

const errorMessage = computed(
  () => error.value?.message || 'Failed to load SpaceX rockets. Please try again.',
)

const canRetry = computed(() => {
  if (!error.value) {
    return false
  }
  return isAppApiError(error.value) ? error.value.isRetryable : true
})

function handleAddRocket(payload: LocalRocketInput) {
  const created = rocketStore.addRocket(payload)

  if (isFiltering.value && !filteredRockets.value.some((rocket) => rocket.id === created.id)) {
    resetSearch()
    snackbar.message =
      'Rocket added successfully. Search filter was cleared to show the new rocket.'
  } else {
    snackbar.message = 'Rocket added successfully.'
  }

  snackbar.show = true
}

onMounted(() => {
  document.title = 'SpaceX Rockets'
})
</script>
