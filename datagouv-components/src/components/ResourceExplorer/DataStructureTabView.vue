<template>
  <ClientOnly>
    <DataStructure
      :resource
      flush
    />
    <template #fallback>
      <DataStructureSkeleton flush />
    </template>
  </ClientOnly>
</template>

<script setup lang="ts">
import ClientOnly from '../ClientOnly.vue'
import DataStructure from '../ResourceAccordion/DataStructure.vue'
import DataStructureSkeleton from '../ResourceAccordion/DataStructureSkeleton.vue'
import type { Resource } from '../../types/resources'

defineProps<{
  resource: Resource
}>()
</script>
