<template>
  <dl class="rocket-detail-metadata ma-0" data-testid="rocket-detail-metadata">
    <div class="rocket-detail-metadata__item">
      <dt class="text-body-2 text-secondary mb-1">Launch Cost</dt>
      <dd
        class="text-subtitle-1 font-weight-bold text-primary ma-0"
        data-testid="detail-launch-cost"
      >
        {{ formattedLaunchCost }}
      </dd>
    </div>

    <div class="rocket-detail-metadata__item">
      <dt class="text-body-2 text-secondary mb-1">Country</dt>
      <dd class="text-subtitle-1 font-weight-bold text-primary ma-0" data-testid="detail-country">
        {{ formattedCountry }}
      </dd>
    </div>

    <div class="rocket-detail-metadata__item">
      <dt class="text-body-2 text-secondary mb-1">Maiden Flight</dt>
      <dd
        class="text-subtitle-1 font-weight-bold text-primary ma-0"
        data-testid="detail-maiden-flight"
      >
        {{ formattedMaidenFlight }}
      </dd>
    </div>
  </dl>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import type { CombinedRocket } from '../../types/rocket.types'
import {
  formatCountryCode,
  formatLaunchCost,
  formatMaidenFlight,
} from '../../utils/rocket-formatters'

const props = defineProps<{
  rocket: CombinedRocket
}>()

const formattedLaunchCost = computed(() => formatLaunchCost(props.rocket.launch_cost))
const formattedCountry = computed(() => formatCountryCode(props.rocket.manufacturer?.country_code))
const formattedMaidenFlight = computed(() => formatMaidenFlight(props.rocket.maiden_flight))
</script>

<style scoped>
.rocket-detail-metadata__item {
  border-top: 1px solid rgba(17, 24, 39, 0.08);
  padding: 16px 0;
}

.rocket-detail-metadata__item:last-child {
  padding-bottom: 0;
}
</style>
