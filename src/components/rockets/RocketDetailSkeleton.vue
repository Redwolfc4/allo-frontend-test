<template>
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading rocket details"
    class="rocket-detail-skeleton"
    data-testid="detail-loading"
  >
    <div class="rocket-detail-skeleton__hero">
      <div class="rocket-detail-skeleton__header">
        <AppSkeleton type="text" width="55%" height="36" rounded="md" />
      </div>

      <div class="rocket-detail-skeleton__media">
        <v-responsive :aspect-ratio="4 / 5" class="rounded-lg overflow-hidden">
          <AppSkeleton type="image" rounded="lg" class="fill-height" />
        </v-responsive>
      </div>

      <div class="rocket-detail-skeleton__meta">
        <div v-for="item in 3" :key="item" class="rocket-detail-skeleton__meta-item">
          <AppSkeleton type="text" width="96" height="16" class="mb-2" />
          <AppSkeleton type="text" width="160" height="22" />
        </div>
      </div>
    </div>

    <v-divider class="my-6 my-md-8" />

    <div>
      <AppSkeleton type="text" width="180" height="26" class="mb-4" />
      <AppSkeleton type="text" width="100%" height="18" class="mb-2" />
      <AppSkeleton type="text" width="94%" height="18" class="mb-2" />
      <AppSkeleton type="text" width="76%" height="18" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import AppSkeleton from '../ui/AppSkeleton.vue'
</script>

<style scoped>
.rocket-detail-skeleton__hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
}

.rocket-detail-skeleton__header {
  order: 1;
}

.rocket-detail-skeleton__media {
  order: 2;
}

.rocket-detail-skeleton__meta {
  order: 3;
}

.rocket-detail-skeleton__meta-item {
  border-top: 1px solid rgba(17, 24, 39, 0.08);
  padding: 16px 0;
}

@media (min-width: 960px) {
  .rocket-detail-skeleton__hero {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    grid-template-rows: auto 1fr;
    column-gap: 32px;
    row-gap: 16px;
    align-items: start;
  }

  .rocket-detail-skeleton__media {
    grid-column: 1;
    grid-row: 1 / span 2;
    order: 0;
  }

  .rocket-detail-skeleton__header {
    grid-column: 2;
    grid-row: 1;
    order: 0;
  }

  .rocket-detail-skeleton__meta {
    grid-column: 2;
    grid-row: 2;
    order: 0;
  }
}
</style>
