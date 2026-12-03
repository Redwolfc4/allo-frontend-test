<template>
  <v-row data-testid="rocket-list">
    <v-col v-for="rocket in rockets" :key="rocket.id" cols="12" sm="6" md="4" lg="4" xl="3">
      <RocketCard :rocket="rocket" />
    </v-col>
  </v-row>
</template>

<script lang="ts" setup>
import type { CombinedRocket } from '../../types/rocket.types'
import RocketCard from './RocketCard.vue'

defineProps<{
  rockets: CombinedRocket[]
}>()
</script>
