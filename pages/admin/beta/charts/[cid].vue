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
        :description="t('Les visualisations « {class} » ne s’éditent pas encore ici.', { class: visualizationClass(visualization) })"
      >
        <template #actions>
          <BrandedButton
            color="secondary"
            href="/admin/site/charts"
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
import { BlankState, BrandedButton, isChart, LoadingBlock, toChartForm, visualizationClass } from '@datagouv/components-next'
import { RiErrorWarningLine } from '@remixicon/vue'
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
