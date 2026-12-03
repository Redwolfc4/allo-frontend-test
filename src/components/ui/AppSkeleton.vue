<template>
  <v-skeleton-loader
    :type="type"
    :width="width"
    :height="height"
    :max-width="maxWidth"
    :color="color"
    :boilerplate="boilerplate"
    :class="['app-skeleton', roundedClass]"
  />
</template>

<script lang="ts" setup>
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    type?: string
    width?: string | number
    height?: string | number
    maxWidth?: string | number
    rounded?: string | boolean
    color?: string
    boilerplate?: boolean
  }>(),
  {
    type: 'text',
    width: '100%',
    height: undefined,
    maxWidth: undefined,
    rounded: 'md',
    color: 'surface-variant',
    boilerplate: false,
  },
)

const roundedClass = computed(() => {
  if (props.rounded === false || props.rounded === '0') {
    return 'rounded-0'
  }
  if (props.rounded === true) {
    return 'rounded'
  }
  return `rounded-${props.rounded}`
})
</script>

<style scoped>
.app-skeleton {
  overflow: hidden;
}

.app-skeleton :deep(.v-skeleton-loader__bone) {
  margin: 0;
  width: 100%;
  height: 100%;
}
</style>
