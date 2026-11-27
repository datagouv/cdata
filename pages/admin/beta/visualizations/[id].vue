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
      <template v-else-if="isIndicator(visualization)">
        <IndicatorConfigurator
          v-if="indicatorForm"
          v-model="indicatorForm"
          :initial-indicator="visualization"
        />
      </template>
      <BlankState
        v-else
        data-testid="visualization-unsupported"
        :icon="RiErrorWarningLine"
        :title="t('Ce type de visualisation ne peut pas encore être modifié')"
        :description="t('Les visualisations « {class} » ne s’éditent pas encore ici.', { class: visualizationClass(visualization) })"
      >
        <template #actions>
          <BrandedButton
            color="secondary"
            href="/admin/site/visualizations"
          >
            {{ t('Retour aux visualisations') }}
          </BrandedButton>
        </template>
      </BlankState>
    </LoadingBlock>
  </div>
</template>

<script setup lang="ts">
import type { ChartForm, IndicatorForm, Visualization } from '@datagouv/components-next'
import { BlankState, BrandedButton, isChart, isIndicator, LoadingBlock, toChartForm, toIndicatorForm, visualizationClass } from '@datagouv/components-next'
import { RiErrorWarningLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ChartConfigurator from '~/components/Charts/ChartConfigurator.vue'
import IndicatorConfigurator from '~/components/Visualizations/IndicatorConfigurator.vue'

const route = useRoute()
const { t } = useTranslation()

const id = route.params.id as string

// Any type can be asked for by its id: the types without an editor say so.
const { data: loadedVisualization, status } = await useAPI<Visualization>(`/api/1/visualizations/${id}/`, { lazy: true, server: false })

const chartForm = ref<ChartForm | null>(null)
const indicatorForm = ref<IndicatorForm | null>(null)
watchEffect(() => {
  if (!loadedVisualization.value) return
  if (isChart(loadedVisualization.value)) chartForm.value = toChartForm(loadedVisualization.value)
  else if (isIndicator(loadedVisualization.value)) indicatorForm.value = toIndicatorForm(loadedVisualization.value)
})
</script>
