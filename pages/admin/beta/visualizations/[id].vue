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
      <BlankState
        v-else
        data-testid="visualization-unsupported"
        :icon="RiErrorWarningLine"
        :title="t('Ce type de visualisation ne peut pas encore être modifié')"
        :description="t('Les visualisations « {type} » ne s’éditent pas encore ici.', { type: typeName(visualization) })"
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
import type { ChartForm, Visualization } from '@datagouv/components-next'
import { BlankState, BrandedButton, isChart, LoadingBlock, toChartForm, visualizationTypeOptions } from '@datagouv/components-next'
import { RiErrorWarningLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ChartConfigurator from '~/components/Charts/ChartConfigurator.vue'

const route = useRoute()
const { t } = useTranslation()

const id = route.params.id as string

const { data: loadedVisualization, status } = await useAPI<Visualization>(`/api/1/visualizations/${id}/`, { lazy: true, server: false })

// A type udata ships before cdata has no label: its raw class tells the admin which one it is.
function typeName(visualization: Visualization): string {
  return visualizationTypeOptions(t).find(option => option.class === visualization.content.class)?.label ?? visualization.content.class
}

const chartForm = ref<ChartForm | null>(null)
watchEffect(() => {
  if (loadedVisualization.value && isChart(loadedVisualization.value)) {
    chartForm.value = toChartForm(loadedVisualization.value)
  }
})
</script>
