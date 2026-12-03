<template>
  <div role="status" aria-live="polite" data-testid="loading-state">
    <span class="sr-only">{{ label }}</span>
    <v-row>
      <v-col v-for="index in count" :key="index" cols="12" sm="6" md="4" lg="4" xl="3">
        <v-card variant="outlined" color="surface" class="h-100 border d-flex flex-column">
          <v-responsive :aspect-ratio="16 / 10">
            <AppSkeleton type="image" rounded="0" class="fill-height" />
          </v-responsive>

          <div class="pa-5 d-flex flex-column flex-grow-1">
            <AppSkeleton type="text" width="58%" height="22" class="mb-3" />

            <AppSkeleton type="text" width="100%" height="14" class="mb-2" />
            <AppSkeleton type="text" width="92%" height="14" class="mb-2" />
            <AppSkeleton type="text" width="68%" height="14" class="mb-5" />

            <div class="mt-auto pt-3 d-flex align-center justify-space-between border-t">
              <AppSkeleton type="text" width="84" height="16" />
              <AppSkeleton type="avatar" width="18" height="18" rounded="sm" />
            </div>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </div>
</template>

<script lang="ts" setup>
import AppSkeleton from './AppSkeleton.vue'

withDefaults(
  defineProps<{
    count?: number
    label?: string
  }>(),
  {
    count: 6,
    label: 'Loading SpaceX rockets...',
  },
)
</script>
