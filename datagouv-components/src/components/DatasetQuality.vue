<template>
  <!-- The missing criteria are listed in the toggletip only. -->
  <QualityToggletip :score="quality.score">
    <DatasetQualityTooltipContent :quality />
  </QualityToggletip>
</template>

<script setup lang="ts">
import type { Quality } from '../types/datasets'
import QualityToggletip from './QualityToggletip.vue'
import DatasetQualityTooltipContent from './DatasetQualityTooltipContent.vue'

defineProps<{
  quality: Quality
}>()
</script>
