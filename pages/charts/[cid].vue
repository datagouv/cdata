<template>
  <LoadingBlock
    v-if="chart"
    v-slot="{ data: loadedChart }"
    :status
    :data="chart"
  >
    <ChartPage
      :chart="loadedChart"
      :sources
    />
  </LoadingBlock>
</template>

<script setup lang="ts">
import { LoadingBlock, useTranslation, type Chart } from '@datagouv/components-next'
import ChartPage from '~/components/Charts/ChartPage.vue'
import { useChartSources } from '~/composables/useChartSources'

const route = useRoute()
const config = useRuntimeConfig()
const { t } = useTranslation()

const url = computed(() => `/api/1/visualizations/${route.params.cid}/`)
const { data: chart, status } = await useAPI<Chart>(url, { showErrorPage: true })

const { data: sources } = await useChartSources(chart)

useSeoMeta({
  title: computed(() => t('Graphique - {title} | {site}', { title: chart.value?.title ?? '', site: config.public.title })),
  description: computed(() => normalizeSeoDescription(chart.value?.description)),
})
</script>
