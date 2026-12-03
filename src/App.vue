<template>
  <v-app>
    <v-app-bar flat border="b" color="surface" height="64">
      <v-container class="app-container d-flex align-center px-4 px-sm-6">
        <router-link
          to="/"
          class="d-inline-flex align-center text-decoration-none text-primary font-weight-bold text-subtitle-1"
        >
          <v-icon icon="mdi-rocket-launch-outline" size="20" class="mr-2" aria-hidden="true" />
          <span>SpaceX Rockets</span>
        </router-link>
      </v-container>
    </v-app-bar>

    <v-main class="bg-background">
      <router-view v-if="isMatchedRoute" />
      <v-container v-else class="app-container py-10 px-4 px-sm-6">
        <h1 class="text-h5 font-weight-bold text-primary mb-2">Page Not Found</h1>
        <p class="text-body-2 text-secondary mb-4">The requested route does not exist.</p>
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
