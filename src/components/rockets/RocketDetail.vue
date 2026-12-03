<template>
  <article class="rocket-detail" data-testid="detail-success">
    <div class="rocket-detail__hero">
      <header class="rocket-detail__header">
        <p
          v-if="familyVariantLabel"
          class="text-overline text-secondary mb-1"
          data-testid="detail-family-variant"
        >
          {{ familyVariantLabel }}
        </p>

        <h1
          class="text-h5 text-md-h4 font-weight-bold text-primary rocket-detail__title ma-0"
          data-testid="detail-name"
        >
          {{ displayName }}
        </h1>

        <div v-if="hasStatusBadges" class="d-flex flex-wrap ga-2 mt-3" data-testid="detail-badges">
          <v-chip
            v-if="rocket.active !== null && rocket.active !== undefined"
            size="small"
            variant="tonal"
            :color="rocket.active ? 'success' : 'secondary'"
          >
            {{ rocket.active ? 'Active' : 'Retired' }}
          </v-chip>
          <v-chip
            v-if="rocket.reusable !== null && rocket.reusable !== undefined"
            size="small"
            variant="tonal"
            :color="rocket.reusable ? 'primary' : 'secondary'"
          >
            {{ rocket.reusable ? 'Reusable' : 'Expendable' }}
          </v-chip>
          <v-chip v-if="aliasLabel" size="small" variant="outlined" color="secondary">
            Alias: {{ aliasLabel }}
          </v-chip>
        </div>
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
        class="text-body-1 text-secondary text-justify rocket-detail__description ma-0"
        data-testid="detail-description"
      >
        {{ displayDescription }}
      </p>

      <div
        v-if="rocketInfoUrl || rocketWikiUrl"
        class="d-flex flex-wrap ga-3 mt-4"
        data-testid="detail-external-links"
      >
        <v-btn
          v-if="rocketInfoUrl"
          :href="rocketInfoUrl"
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          size="small"
          prepend-icon="mdi-open-in-new"
        >
          Official Page
        </v-btn>
        <v-btn
          v-if="rocketWikiUrl"
          :href="rocketWikiUrl"
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          size="small"
          prepend-icon="mdi-wikipedia"
        >
          Wikipedia
        </v-btn>
      </div>
    </section>

    <v-divider class="my-6 my-md-8" />

    <section aria-labelledby="specs-heading" data-testid="rocket-detail-specs">
      <h2 id="specs-heading" class="text-h6 font-weight-bold text-primary mb-4">
        Technical Specifications
      </h2>
      <dl class="rocket-detail__grid ma-0">
        <div v-for="item in technicalSpecs" :key="item.label" class="rocket-detail__stat">
          <dt class="text-caption text-secondary mb-1">{{ item.label }}</dt>
          <dd class="text-body-1 font-weight-semibold text-primary ma-0">{{ item.value }}</dd>
        </div>
      </dl>
    </section>

    <v-divider class="my-6 my-md-8" />

    <section aria-labelledby="flight-record-heading" data-testid="rocket-detail-flight-record">
      <h2 id="flight-record-heading" class="text-h6 font-weight-bold text-primary mb-4">
        Launch &amp; Landing Record
      </h2>
      <dl class="rocket-detail__grid ma-0">
        <div v-for="item in flightRecord" :key="item.label" class="rocket-detail__stat">
          <dt class="text-caption text-secondary mb-1">{{ item.label }}</dt>
          <dd class="text-body-1 font-weight-semibold text-primary ma-0">{{ item.value }}</dd>
        </div>
      </dl>
    </section>

    <v-divider class="my-6 my-md-8" />

    <section aria-labelledby="manufacturer-heading" data-testid="rocket-detail-manufacturer">
      <h2 id="manufacturer-heading" class="text-h6 font-weight-bold text-primary mb-4">
        Manufacturer
      </h2>

      <dl class="rocket-detail__grid mb-4 ma-0">
        <div v-for="item in manufacturerSpecs" :key="item.label" class="rocket-detail__stat">
          <dt class="text-caption text-secondary mb-1">{{ item.label }}</dt>
          <dd class="text-body-1 font-weight-semibold text-primary ma-0">{{ item.value }}</dd>
        </div>
      </dl>

      <p
        v-if="manufacturerDescription"
        class="text-body-2 text-secondary text-justify rocket-detail__description ma-0"
      >
        {{ manufacturerDescription }}
      </p>

      <div v-if="manufacturerInfoUrl || manufacturerWikiUrl" class="d-flex flex-wrap ga-3 mt-4">
        <v-btn
          v-if="manufacturerInfoUrl"
          :href="manufacturerInfoUrl"
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          size="small"
          prepend-icon="mdi-open-in-new"
        >
          Manufacturer Site
        </v-btn>
        <v-btn
          v-if="manufacturerWikiUrl"
          :href="manufacturerWikiUrl"
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          size="small"
          prepend-icon="mdi-wikipedia"
        >
          Manufacturer Wiki
        </v-btn>
      </div>
    </section>
  </article>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { CombinedRocket } from '../../types/rocket.types'
import {
  formatCountValue,
  formatMetricValue,
  formatStageRange,
  formatTextOrFallback,
  getRocketDisplayDescription,
  getRocketDisplayName,
  getSafeExternalUrl,
} from '../../utils/rocket-formatters'
import RocketDetailMetadata from './RocketDetailMetadata.vue'
import RocketImage from './RocketImage.vue'

const props = defineProps<{
  rocket: CombinedRocket
}>()

const displayName = computed(() => getRocketDisplayName(props.rocket))
const displayDescription = computed(() => getRocketDisplayDescription(props.rocket.description))

const familyVariantLabel = computed(() => {
  const parts = [props.rocket.family, props.rocket.variant]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter((part) => part.length > 0)
  return parts.length > 0 ? parts.join(' · Variant ') : null
})

const aliasLabel = computed(() => {
  const alias = typeof props.rocket.alias === 'string' ? props.rocket.alias.trim() : ''
  return alias.length > 0 ? alias : null
})

const hasStatusBadges = computed(
  () =>
    (props.rocket.active !== null && props.rocket.active !== undefined) ||
    (props.rocket.reusable !== null && props.rocket.reusable !== undefined) ||
    Boolean(aliasLabel.value),
)

const rocketInfoUrl = computed(() => getSafeExternalUrl(props.rocket.info_url))
const rocketWikiUrl = computed(() => getSafeExternalUrl(props.rocket.wiki_url))

const technicalSpecs = computed(() => [
  { label: 'Stages', value: formatStageRange(props.rocket.min_stage, props.rocket.max_stage) },
  { label: 'Length', value: formatMetricValue(props.rocket.length, 'm') },
  { label: 'Diameter', value: formatMetricValue(props.rocket.diameter, 'm') },
  { label: 'Launch Mass', value: formatMetricValue(props.rocket.launch_mass, 't') },
  { label: 'LEO Capacity', value: formatMetricValue(props.rocket.leo_capacity, 'kg') },
  { label: 'GTO Capacity', value: formatMetricValue(props.rocket.gto_capacity, 'kg') },
  { label: 'Takeoff Thrust', value: formatMetricValue(props.rocket.to_thrust, 'kN') },
  { label: 'Apogee', value: formatMetricValue(props.rocket.apogee, 'km') },
  { label: 'Vehicle Range', value: formatMetricValue(props.rocket.vehicle_range, 'km') },
])

const flightRecord = computed(() => [
  { label: 'Total Launches', value: formatCountValue(props.rocket.total_launch_count) },
  { label: 'Successful Launches', value: formatCountValue(props.rocket.successful_launches) },
  { label: 'Failed Launches', value: formatCountValue(props.rocket.failed_launches) },
  { label: 'Pending Launches', value: formatCountValue(props.rocket.pending_launches) },
  {
    label: 'Consecutive Successes',
    value: formatCountValue(props.rocket.consecutive_successful_launches),
  },
  { label: 'Attempted Landings', value: formatCountValue(props.rocket.attempted_landings) },
  { label: 'Successful Landings', value: formatCountValue(props.rocket.successful_landings) },
  { label: 'Failed Landings', value: formatCountValue(props.rocket.failed_landings) },
  {
    label: 'Consecutive Landings',
    value: formatCountValue(props.rocket.consecutive_successful_landings),
  },
])

const manufacturerSpecs = computed(() => {
  const m = props.rocket.manufacturer
  const nameWithAbbrev =
    m?.name && m?.abbrev ? `${m.name} (${m.abbrev})` : formatTextOrFallback(m?.name)

  return [
    { label: 'Organization', value: nameWithAbbrev },
    { label: 'Type', value: formatTextOrFallback(m?.type) },
    { label: 'Founded', value: formatTextOrFallback(m?.founding_year) },
    { label: 'Administrator', value: formatTextOrFallback(m?.administrator) },
    { label: 'Launchers', value: formatTextOrFallback(m?.launchers) },
    { label: 'Spacecraft', value: formatTextOrFallback(m?.spacecraft) },
    { label: 'Total Launches', value: formatCountValue(m?.total_launch_count) },
    { label: 'Successful Launches', value: formatCountValue(m?.successful_launches) },
    { label: 'Successful Landings', value: formatCountValue(m?.successful_landings) },
  ]
})

const manufacturerDescription = computed(() => {
  const desc = props.rocket.manufacturer?.description
  return typeof desc === 'string' && desc.trim().length > 0 ? desc.trim() : null
})

const manufacturerInfoUrl = computed(() => getSafeExternalUrl(props.rocket.manufacturer?.info_url))
const manufacturerWikiUrl = computed(() => getSafeExternalUrl(props.rocket.manufacturer?.wiki_url))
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
  overflow-wrap: anywhere;
  white-space: pre-line;
}

.rocket-detail__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px 24px;
}

.rocket-detail__stat {
  border-top: 1px solid rgba(17, 24, 39, 0.08);
  padding-top: 12px;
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
