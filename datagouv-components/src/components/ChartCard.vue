<template>
  <ObjectCard
    :url="chartUrl || chart.page"
    :icon="chartIcon"
    media-size="xl"
  >
    <template #media>
      <IndicatorViewer
        v-if="isIndicator(chart)"
        :indicator="chart"
        size="card"
      />
      <CardMedia
        v-else
        :src="chart.image"
        :alt="chart.title"
        kind="chart"
      />
    </template>
    <template #title>
      {{ chart.title }}
    </template>
    <template
      v-if="getChartStatus(chart) !== 'public'"
      #badge
    >
      <ChartBadge :chart />
    </template>

    <ObjectCardOwner
      v-if="chart.organization || chart.owner"
      show-details
      :organization="chart.organization"
      :owner="chart.owner"
      :organization-url="organizationUrl"
    />
    <ObjectCardMeta>
      <TranslationT
        tag="span"
        class="tabular-nums"
        keypath="Mis à jour {date}"
      >
        <template #date>
          <FormattedDate
            :date="chart.last_modified"
            format="relative"
            :options="{ dateStyle: 'medium' }"
          />
        </template>
      </TranslationT>
    </ObjectCardMeta>
    <ObjectCardMeta class="mt-1 max-[480px]:hidden">
      <ObjectCardMetric
        :icon="RiEyeLine"
        :value="chart.metrics.views"
        :label="t('{n} vues | {n} vue | {n} vues', chart.metrics.views)"
      />
    </ObjectCardMeta>
    <ObjectCardShortDescription
      :text="chart.description"
      class="max-md:hidden"
    />
    <slot />
  </ObjectCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  RiBarChartBoxLine,
  RiEyeLine,
  RiLineChartLine,
} from '@remixicon/vue'
import type { RouteLocationRaw } from 'vue-router'
import { getChartStatus } from '../functions/objectStatus'
import { isChart, isIndicator, visualizationTypeIcon } from '../functions/visualizations'
import type { Visualization } from '../types/visualizations'
import { useTranslation } from '../composables/useTranslation'
import CardMedia from './CardMedia.vue'
import ChartBadge from './ChartBadge.vue'
import FormattedDate from './FormattedDate.vue'
import IndicatorViewer from './Visualization/IndicatorViewer.vue'
import ObjectCard from './ObjectCard.vue'
import ObjectCardShortDescription from './ObjectCardShortDescription.vue'
import ObjectCardMeta from './ObjectCardMeta.vue'
import ObjectCardMetric from './ObjectCardMetric.vue'
import ObjectCardOwner from './ObjectCardOwner.vue'
import TranslationT from './TranslationT.vue'

const props = defineProps<{
  chart: Visualization
  chartUrl?: RouteLocationRaw
  organizationUrl?: RouteLocationRaw
}>()

const { t } = useTranslation()

// A class unknown to this version comes without series: it gets the default icon.
const chartIcon = computed(() => {
  if (isIndicator(props.chart)) return visualizationTypeIcon('Indicator')
  return isChart(props.chart) && props.chart.series[0]?.type === 'line' ? RiLineChartLine : RiBarChartBoxLine
})
</script>
