<template>
  <ChartViewerWrapper
    v-if="isChart(visualization)"
    ref="chartViewerWrapperRef"
    :chart="visualization"
  />
  <IndicatorViewer
    v-else-if="isIndicator(visualization)"
    ref="indicatorViewerRef"
    :indicator="visualization"
  />
  <BlankState
    v-else
    data-testid="visualization-unsupported"
    :icon="RiErrorWarningLine"
    :title="t('Cette visualisation ne peut pas être affichée')"
    :description="t('Ce type de visualisation n’est pas encore pris en charge.')"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RiErrorWarningLine } from '@remixicon/vue'
import BlankState from '../BlankState.vue'
import ChartViewerWrapper from '../Chart/ChartViewerWrapper.vue'
import IndicatorViewer from './IndicatorViewer.vue'
import { useTranslation } from '../../composables/useTranslation'
import { isChart, isIndicator } from '../../functions/visualizations'
import type { Visualization, VisualizationForApi } from '../../types/visualizations'

defineProps<{
  visualization: Visualization | VisualizationForApi
}>()

const { t } = useTranslation()
const chartViewerWrapperRef = ref<InstanceType<typeof ChartViewerWrapper> | null>(null)
const indicatorViewerRef = ref<InstanceType<typeof IndicatorViewer> | null>(null)

// A class this version does not render yet (udata ships types first) has no viewer, hence no image.
async function capture(): Promise<string | null> {
  return (await (chartViewerWrapperRef.value ?? indicatorViewerRef.value)?.capture()) ?? null
}

defineExpose({ capture })
</script>
