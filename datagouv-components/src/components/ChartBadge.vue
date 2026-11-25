<template>
  <ObjectStatusBadge
    :status="getChartStatus(chart)"
    :size
  />
</template>

<script setup lang="ts">
import { getChartStatus } from '../functions/objectStatus'
import type { Visualization } from '../types/visualizations'
import ObjectStatusBadge from './ObjectStatusBadge.vue'

defineProps<{
  chart: Visualization
  size?: 'xs' | 'sm'
}>()
</script>
