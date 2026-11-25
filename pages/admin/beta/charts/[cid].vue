<template>
  <div>
    <Breadcrumb>
      <BreadcrumbItem to="/">
        {{ $t('Accueil') }}
      </BreadcrumbItem>
      <BreadcrumbItem>
        {{ $t('Visualisations') }}
      </BreadcrumbItem>
      <BreadcrumbItem>
        {{ $t('Édition') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <LoadingBlock
      v-slot="{ data: visualization }"
      :status
      :data="loadedVisualization"
    >
      <template v-if="isChart(visualization)">
        <ChartConfigurator
          v-if="chartForm"
          v-model="chartForm"
          :initial-chart="visualization"
        />
      </template>
      <p
        v-else
        data-testid="visualization-unsupported"
        class="text-sm text-gray-medium"
      >
        {{ unsupportedVisualizationLabel(t) }}
      </p>
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import type { ChartForm, Visualization } from '@datagouv/components-next'
import { isChart, LoadingBlock, toChartForm, unsupportedVisualizationLabel } from '@datagouv/components-next'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ChartConfigurator from '~/components/Charts/ChartConfigurator.vue'

const route = useRoute()
const { t } = useTranslation()

const cid = route.params.cid as string

// Any type can be asked for by its id: only a chart has an editor yet.
const { data: loadedVisualization, status } = await useAPI<Visualization>(`/api/1/visualizations/${cid}/`, { lazy: true, server: false })

const chartForm = ref<ChartForm | null>(null)
watchEffect(() => {
  if (loadedVisualization.value && isChart(loadedVisualization.value)) {
    chartForm.value = toChartForm(loadedVisualization.value)
  }
})
</script>
