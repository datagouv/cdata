<template>
  <!-- The title of a metadata section, on every object: 14/20, weight 500, uppercase. -->
  <component
    :is="as"
    class="m-0 text-sm/5 font-medium uppercase text-gray-title"
  >
    <slot />
  </component>
</template>

<script setup lang="ts">
import type { TitleTag } from '../types/ui'

withDefaults(defineProps<{
  as?: TitleTag | 'div'
}>(), {
  as: 'h3',
})
</script>
