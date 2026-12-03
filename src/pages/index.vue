<template>
  <v-container class="py-8">
    <h1 class="text-h5 mb-4">SpaceX Rockets</h1>

    <p v-if="isLoading" data-testid="list-loading">Loading rockets...</p>

    <div v-else-if="isError" data-testid="list-error">
      <p class="mb-2">{{ error?.message || 'Failed to load rockets.' }}</p>
      <v-btn variant="outlined" @click="refetch()">Retry</v-btn>
    </div>

    <div v-else data-testid="list-success">
      <p class="mb-4">Total rockets: {{ rockets.length }}</p>
      <ul>
        <li v-for="rocket in rockets" :key="rocket.id" class="mb-2">
          <router-link :to="`/rockets/${rocket.id}`">
            {{ rocket.full_name || rocket.name || `Rocket #${rocket.id}` }}
          </router-link>
          <span> ({{ rocket.source }})</span>
        </li>
      </ul>
    </div>
  </v-container>
</template>

<script lang="ts" setup>
import { onMounted } from 'vue'
import { useCombinedRockets } from '../composables/useCombinedRockets'

const { rockets, isLoading, isError, error, refetch } = useCombinedRockets()

onMounted(() => {
  document.title = 'SpaceX Rockets'
})
</script>
