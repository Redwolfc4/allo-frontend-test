<template>
  <v-app>
    <v-main>
      <router-view v-if="isMatchedRoute" />
      <v-container v-else class="py-8">
        <h1 class="text-h5 mb-2">Page Not Found</h1>
        <p class="mb-4">The requested route does not exist.</p>
        <router-link to="/">Back to Rocket List</router-link>
      </v-container>
    </v-main>
  </v-app>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const isMatchedRoute = computed(() => route.matched.length > 0)
</script>
