<template>
  <ObjectCard
    :url="visualizationUrl || visualization.page"
    :icon="visualizationIcon"
    media-size="xl"
  >
    <template #media>
      <IndicatorViewer
        v-if="isIndicator(visualization)"
        :indicator="visualization"
        size="card"
      />
      <CardMedia
        v-else
        :src="visualization.image"
        :alt="visualization.title"
        kind="chart"
      />
    </template>
    <template #title>
      {{ visualization.title }}
    </template>
    <template
      v-if="getVisualizationStatus(visualization) !== 'public'"
      #badge
    >
      <VisualizationBadge :visualization />
    </template>

    <ObjectCardOwner
      v-if="visualization.organization || visualization.owner"
      show-details
      :organization="visualization.organization"
      :owner="visualization.owner"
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
            :date="visualization.last_modified"
            format="relative"
            :options="{ dateStyle: 'medium' }"
          />
        </template>
      </TranslationT>
    </ObjectCardMeta>
    <ObjectCardMeta class="mt-1 max-[480px]:hidden">
      <ObjectCardMetric
        :icon="RiEyeLine"
        :value="visualization.metrics.views"
        :label="t('{n} vues | {n} vue | {n} vues', visualization.metrics.views)"
      />
    </ObjectCardMeta>
    <ObjectCardShortDescription
      :text="visualization.description"
      class="max-md:hidden"
    />
    <slot />
  </ObjectCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { RiBarChartBoxLine, RiEyeLine } from '@remixicon/vue'
import type { RouteLocationRaw } from 'vue-router'
import { CHART_TYPE_ICONS } from '../functions/charts'
import { getVisualizationStatus } from '../functions/objectStatus'
import { isChart, isIndicator, visualizationTypeOptions } from '../functions/visualizations'
import type { Visualization } from '../types/visualizations'
import { useTranslation } from '../composables/useTranslation'
import CardMedia from './CardMedia.vue'
import FormattedDate from './FormattedDate.vue'
import IndicatorViewer from './Visualization/IndicatorViewer.vue'
import ObjectCard from './ObjectCard.vue'
import ObjectCardShortDescription from './ObjectCardShortDescription.vue'
import ObjectCardMeta from './ObjectCardMeta.vue'
import ObjectCardMetric from './ObjectCardMetric.vue'
import ObjectCardOwner from './ObjectCardOwner.vue'
import TranslationT from './TranslationT.vue'
import VisualizationBadge from './VisualizationBadge.vue'

const props = defineProps<{
  visualization: Visualization
  visualizationUrl?: RouteLocationRaw
  organizationUrl?: RouteLocationRaw
}>()

const { t } = useTranslation()
const typeOptions = visualizationTypeOptions(t)

// A class unknown to this version gets the default icon.
const visualizationIcon = computed(() => {
  const { visualization } = props
  if (isChart(visualization)) {
    const type = visualization.content.series[0]?.type
    return (type && CHART_TYPE_ICONS[type]) || RiBarChartBoxLine
  }
  return typeOptions.find(option => option.class === visualization.content.class)?.icon ?? RiBarChartBoxLine
})
</script>
