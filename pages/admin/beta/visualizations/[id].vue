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
      <template v-if="isChart(visualization) || isIndicator(visualization)">
        <VisualizationEditor
          v-if="drafts"
          v-model="drafts"
          :initial-visualization="visualization"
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
import type { Visualization } from '@datagouv/components-next'
import { BlankState, BrandedButton, isChart, isIndicator, LoadingBlock, visualizationTypeOptions } from '@datagouv/components-next'
import { RiErrorWarningLine } from '@remixicon/vue'
import BreadcrumbItem from '~/components/Breadcrumbs/BreadcrumbItem.vue'
import VisualizationEditor from '~/components/Visualizations/VisualizationEditor.vue'
import { draftsFrom } from '~/utils/visualizationDrafts'
import type { VisualizationDrafts } from '~/utils/visualizationDrafts'

const route = useRoute()
const { t } = useTranslation()

const id = route.params.id as string

const { data: loadedVisualization, status } = await useAPI<Visualization>(`/api/1/visualizations/${id}/`, { lazy: true, server: false })

// A type udata ships before cdata has no label: its raw class tells the admin which one it is.
function typeName(visualization: Visualization): string {
  return visualizationTypeOptions(t).find(option => option.class === visualization.content.class)?.label ?? visualization.content.class
}

const drafts = ref<VisualizationDrafts | null>(null)
watchEffect(() => {
  const visualization = loadedVisualization.value
  if (visualization && (isChart(visualization) || isIndicator(visualization))) drafts.value = draftsFrom(visualization, t)
})
</script>
