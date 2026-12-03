<template>
  <div class="rocket-image bg-surface-variant overflow-hidden">
    <v-responsive
      v-if="showFallback"
      :aspect-ratio="aspectRatio"
      role="img"
      :aria-label="`${alt} — image unavailable`"
      data-testid="rocket-image-fallback"
    >
      <div class="d-flex flex-column align-center justify-center fill-height pa-4 text-center">
        <v-icon
          icon="mdi-image-off-outline"
          size="28"
          color="secondary"
          class="mb-2"
          aria-hidden="true"
        />
        <span class="text-caption text-secondary">Image unavailable</span>
      </div>
    </v-responsive>

    <v-img
      v-else
      :src="resolvedSrc ?? undefined"
      :alt="alt"
      :aspect-ratio="aspectRatio"
      :cover="cover"
      loading="lazy"
      data-testid="rocket-image-img"
      @loadstart="startLoadTimeout"
      @load="clearLoadTimeout"
      @error="handleError"
    >
      <template #placeholder>
        <AppSkeleton type="image" rounded="0" class="fill-height" />
      </template>
    </v-img>
  </div>
</template>

<script lang="ts" setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { getRocketImageUrl } from '../../utils/rocket-formatters'
import AppSkeleton from '../ui/AppSkeleton.vue'

const IMAGE_LOAD_TIMEOUT_MS = 10_000

const props = withDefaults(
  defineProps<{
    src?: string | null
    alt: string
    aspectRatio?: number | string
    cover?: boolean
  }>(),
  {
    src: null,
    aspectRatio: 16 / 10,
    cover: true,
  },
)

const hasError = ref(false)
let loadTimeoutId: ReturnType<typeof setTimeout> | null = null

function clearLoadTimeout() {
  if (loadTimeoutId !== null) {
    clearTimeout(loadTimeoutId)
    loadTimeoutId = null
  }
}

function startLoadTimeout() {
  clearLoadTimeout()
  loadTimeoutId = setTimeout(() => {
    loadTimeoutId = null
    hasError.value = true
  }, IMAGE_LOAD_TIMEOUT_MS)
}

function handleError() {
  clearLoadTimeout()
  hasError.value = true
}

watch(
  () => props.src,
  () => {
    clearLoadTimeout()
    hasError.value = false
  },
)

onBeforeUnmount(() => {
  clearLoadTimeout()
})

const resolvedSrc = computed(() => getRocketImageUrl(props.src))
const showFallback = computed(() => !resolvedSrc.value || hasError.value)
</script>
