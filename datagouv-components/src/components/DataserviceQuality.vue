<template>
  <!-- The missing criteria are listed in the toggletip only. -->
  <QualityToggletip :score="quality.score">
    <DataserviceQualityTooltipContent :quality />
  </QualityToggletip>
</template>

<script setup lang="ts">
import type { DataserviceQuality } from '../types/dataservices'
import QualityToggletip from './QualityToggletip.vue'
import DataserviceQualityTooltipContent from './DataserviceQualityTooltipContent.vue'

defineProps<{
  quality: DataserviceQuality
}>()
</script>
