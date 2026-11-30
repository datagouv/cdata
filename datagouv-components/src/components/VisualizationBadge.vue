<template>
  <ObjectStatusBadge
    :status="getVisualizationStatus(visualization)"
    :size
  />
</template>

<script setup lang="ts">
import { getVisualizationStatus } from '../functions/objectStatus'
import type { Visualization } from '../types/visualizations'
import ObjectStatusBadge from './ObjectStatusBadge.vue'

defineProps<{
  visualization: Visualization
  size?: 'xs' | 'sm'
}>()
</script>
