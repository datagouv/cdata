<template>
  <ChartViewerWrapper
    v-if="isChart(visualization)"
    ref="chartViewerWrapperRef"
    :chart="visualization"
  />
  <p
    v-else
    data-testid="visualization-unsupported"
    class="text-sm text-gray-medium"
  >
    {{ unsupportedVisualizationLabel(t) }}
  </p>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import ChartViewerWrapper from '../Chart/ChartViewerWrapper.vue'
import { useTranslation } from '../../composables/useTranslation'
import { isChart, unsupportedVisualizationLabel } from '../../functions/visualizations'
import type { Visualization, VisualizationForApi } from '../../types/visualizations'

defineProps<{
  visualization: Visualization | VisualizationForApi
}>()

const { t } = useTranslation()
const chartViewerWrapperRef = ref<InstanceType<typeof ChartViewerWrapper> | null>(null)

// A class this version does not render yet (udata ships types first) has no viewer, hence no image.
async function capture(): Promise<string | null> {
  return (await chartViewerWrapperRef.value?.capture()) ?? null
}

defineExpose({ capture })
</script>
