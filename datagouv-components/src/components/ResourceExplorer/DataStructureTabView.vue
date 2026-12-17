<template>
  <ClientOnly>
    <DataStructure :resource />
    <template #fallback>
      <PreviewLoader />
    </template>
  </ClientOnly>
</template>

<script setup lang="ts">
import ClientOnly from '../ClientOnly.vue'
import DataStructure from '../ResourceAccordion/DataStructure.vue'
import PreviewLoader from '../ResourceAccordion/PreviewLoader.vue'
import type { Resource } from '../../types/resources'

defineProps<{
  resource: Resource
}>()
</script>
