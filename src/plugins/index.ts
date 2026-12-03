/**
 * plugins/index.ts
 *
 * Automatically included in `./src/main.ts`
 */

// Plugins
import { createPinia } from 'pinia'
import { VueQueryPlugin, vueQueryOptions } from './vue-query'
import vuetify from './vuetify'
import router from '../router'

// Types
import type { App } from 'vue'

export function registerPlugins(app: App) {
  app.use(createPinia()).use(VueQueryPlugin, vueQueryOptions).use(vuetify).use(router)
}
