<template>
  <article class="rocket-detail" data-testid="detail-success">
    <div class="rocket-detail__hero">
      <header class="rocket-detail__header">
        <h1
          class="text-h5 text-md-h4 font-weight-bold text-primary rocket-detail__title ma-0"
          data-testid="detail-name"
        >
          {{ displayName }}
        </h1>
      </header>

      <div class="rocket-detail__media">
        <v-sheet rounded="lg" border color="surface-variant" class="overflow-hidden">
          <RocketImage
            :src="rocket.image_url"
            :alt="displayName"
            :aspect-ratio="4 / 5"
            :cover="false"
          />
        </v-sheet>
      </div>

      <div class="rocket-detail__meta">
        <RocketDetailMetadata :rocket="rocket" />
      </div>
    </div>

    <v-divider class="my-6 my-md-8" />

    <section aria-labelledby="about-rocket-heading" data-testid="rocket-detail-about">
      <h2 id="about-rocket-heading" class="text-h6 font-weight-bold text-primary mb-3">
        About This Rocket
      </h2>
      <p
        class="text-body-1 text-secondary rocket-detail__description ma-0"
        data-testid="detail-description"
      >
        {{ displayDescription }}
      </p>
    </section>
  </article>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { CombinedRocket } from '../../types/rocket.types'
import { getRocketDisplayDescription, getRocketDisplayName } from '../../utils/rocket-formatters'
import RocketDetailMetadata from './RocketDetailMetadata.vue'
import RocketImage from './RocketImage.vue'

const props = defineProps<{
  rocket: CombinedRocket
}>()

const displayName = computed(() => getRocketDisplayName(props.rocket))
const displayDescription = computed(() => getRocketDisplayDescription(props.rocket.description))
</script>

<style scoped>
.rocket-detail__hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
}

.rocket-detail__header {
  order: 1;
}

.rocket-detail__media {
  order: 2;
}

.rocket-detail__meta {
  order: 3;
}

.rocket-detail__title {
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.rocket-detail__description {
  line-height: 1.7;
  max-width: 72ch;
  overflow-wrap: anywhere;
  white-space: pre-line;
}

@media (min-width: 960px) {
  .rocket-detail__hero {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    grid-template-rows: auto 1fr;
    column-gap: 32px;
    row-gap: 16px;
    align-items: start;
  }

  .rocket-detail__media {
    grid-column: 1;
    grid-row: 1 / span 2;
    order: 0;
  }

  .rocket-detail__header {
    grid-column: 2;
    grid-row: 1;
    order: 0;
  }

  .rocket-detail__meta {
    grid-column: 2;
    grid-row: 2;
    order: 0;
  }
}
</style>
