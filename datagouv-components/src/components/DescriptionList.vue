<template>
  <dl
    class="grid grid-cols-1 gap-x-6 gap-y-4 p-0 m-0"
    :class="{ 'sm:grid-cols-2': !singleColumn }"
  >
    <slot />
  </dl>
</template>

<script setup lang="ts">
defineProps<{
  // For side metadata and narrow panels: one column at every width.
  singleColumn?: boolean
}>()
</script>
