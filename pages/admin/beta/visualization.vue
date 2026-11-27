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
        {{ $t('Formulaire de publication') }}
      </BreadcrumbItem>
    </Breadcrumb>
    <VisualizationTypeChooser
      v-model="selectedClass"
      class="mb-4"
      :disabled="saved"
    />
    <KeepAlive>
      <ChartConfigurator
        v-if="selectedClass === 'Chart'"
        v-model="chart"
        @saved="saved = true"
      />
      <IndicatorConfigurator
        v-else
        v-model="indicator"
        @saved="saved = true"
      />
    </KeepAlive>
  </div>
</template>

<script setup lang="ts">
import type { ChartForm, IndicatorForm, VisualizationClass } from '@datagouv/components-next'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import ChartConfigurator from '~/components/Charts/ChartConfigurator.vue'
import IndicatorConfigurator from '~/components/Visualizations/IndicatorConfigurator.vue'
import VisualizationTypeChooser from '~/components/Visualizations/VisualizationTypeChooser.vue'

const me = useMe()

const selectedClass = ref<VisualizationClass>('Chart')
const saved = ref(false)

const chart = ref<ChartForm>({
  owned: {
    organization: null,
    owner: me.value.id,
  },
  title: 'Mon graphique',
  description: '',
  private: false,
  x_axis: {
    column_x: '',
    type: 'discrete',
    limit: null,
    sort_combined: '',
  },
  y_axis: {
    label: '',
    min: null,
    max: null,
    unit: '',
    unit_position: 'suffix',
  },
  filter: null,
  chart_type: 'histogram',
  series: [],
  extras: {},
})

const indicator = ref<IndicatorForm>({
  owned: {
    organization: null,
    owner: me.value.id,
  },
  title: 'Mon chiffre clé',
  description: '',
  private: false,
  resource_id: '',
  column: null,
  aggregate: 'count',
  filters: null,
  unit: '',
  unit_position: 'suffix',
  extras: {},
})
</script>
